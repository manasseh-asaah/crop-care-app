// Opt-in data flywheel. On consent, uploads the scan image plus its prediction (and, on
// feedback, the verdict) to the private `contributions` store, so real-world accuracy can
// be measured and the model retrained on Ghana field data. Always records the verdict
// locally; cloud capture is best-effort and never blocks or breaks a scan. Guests get a
// silent anonymous session so their contributions are RLS-scoped without any sign-up.

import { Buffer } from 'buffer';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import { useAppStore } from '../../../core/store/appStore';
import type { Scan } from '../../../core/types';
import { crash } from '../../../lib/crash';
import { setScanFeedback } from '../../../lib/db';
import { supabase } from '../../../lib/supabase';
import { MODEL_VERSION } from '../../diagnosis/models';
import type { FeedbackService, FeedbackSubmission } from '../FeedbackService';

const APP_VERSION = '1.0.0';

export class CloudFeedbackAdapter implements FeedbackService {
  async hasConsent(): Promise<boolean> {
    return useAppStore.getState().contributeData;
  }

  async setConsent(consented: boolean): Promise<void> {
    useAppStore.getState().setContributeData(consented);
  }

  async submit(submission: FeedbackSubmission): Promise<void> {
    await setScanFeedback(submission.scanId, submission.feedback);
    if (!this.enabled()) return;
    try {
      const uid = await this.sessionUid();
      if (!uid || !supabase) return;
      await supabase.from('contributions').update({ feedback: submission.feedback }).eq('scan_id', submission.scanId);
    } catch (e) {
      crash.captureMessage(`contribution feedback failed: ${String(e)}`);
    }
  }

  async capture(scan: Scan): Promise<void> {
    if (!this.enabled() || !scan.imageUri) return;
    try {
      const uid = await this.sessionUid();
      if (!uid || !supabase) return;

      const path = `${uid}/${scan.id}.jpg`;
      const img = await manipulateAsync(scan.imageUri, [{ resize: { width: 1024 } }], {
        base64: true,
        compress: 0.7,
        format: SaveFormat.JPEG,
      });
      const bytes = Buffer.from(img.base64 ?? '', 'base64');
      const body = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
      const { error: upErr } = await supabase.storage
        .from('contributions')
        .upload(path, body, { contentType: 'image/jpeg', upsert: true });

      const det = scan.result.detections[0];
      await supabase.from('contributions').upsert({
        id: scan.id,
        scan_id: scan.id,
        image_path: upErr ? null : path,
        crop: det?.crop ?? null,
        disease: det?.disease ?? null,
        confidence: det?.confidence ?? null,
        status: scan.result.status,
        context_json: scan.context ?? null,
        model_version: MODEL_VERSION,
        app_version: APP_VERSION,
      });
    } catch (e) {
      crash.captureMessage(`contribution capture failed: ${String(e)}`);
    }
  }

  private enabled(): boolean {
    return Boolean(supabase) && useAppStore.getState().contributeData;
  }

  private async sessionUid(): Promise<string | null> {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.id) return data.session.user.id;
    const { data: anon, error } = await supabase.auth.signInAnonymously();
    if (error) return null;
    return anon.session?.user.id ?? null;
  }
}
