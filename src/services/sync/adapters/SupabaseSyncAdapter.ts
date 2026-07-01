// Cloud backup of local scans. Push unsynced rows, then pull the account's rows
// back down. Guest data migrates by pushing the local rows once signed in.

import type { DiagnosisResult, EnvironmentContext, Scan, ScanFeedback } from '../../../core/types';
import { insertScan, markScansSynced, unsyncedScans } from '../../../lib/db';
import { supabase } from '../../../lib/supabase';
import type { SyncService, SyncStatus } from '../SyncService';

interface RemoteScanRow {
  id: string;
  created_at: string;
  image_uri: string | null;
  result_json: DiagnosisResult;
  feedback: string | null;
  context_json: EnvironmentContext | null;
}

function rowToScan(r: RemoteScanRow): Scan {
  return {
    id: r.id,
    createdAt: r.created_at,
    imageUri: r.image_uri ?? '',
    result: r.result_json,
    feedback: (r.feedback as ScanFeedback | null) ?? undefined,
    context: r.context_json ?? undefined,
    synced: true,
  };
}

function scanToRow(scan: Scan, userId: string) {
  return {
    id: scan.id,
    user_id: userId,
    created_at: scan.createdAt,
    result_json: scan.result,
    feedback: scan.feedback ?? null,
    context_json: scan.context ?? null,
    image_uri: scan.imageUri,
  };
}

export class SupabaseSyncAdapter implements SyncService {
  private async userId(): Promise<string | null> {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    // Anonymous sessions are for data contribution only; guest scans stay local.
    if (!user || user.is_anonymous) return null;
    return user.id;
  }

  async status(): Promise<SyncStatus> {
    const pendingCount = (await unsyncedScans()).length;
    const enabled = (await this.userId()) !== null;
    return { enabled, pendingCount };
  }

  async syncNow(): Promise<SyncStatus> {
    const userId = await this.userId();
    if (!supabase || !userId) {
      return { enabled: false, pendingCount: (await unsyncedScans()).length };
    }

    // Push local rows the cloud hasn't seen.
    const pending = await unsyncedScans();
    if (pending.length > 0) {
      const { error } = await supabase.from('scans').upsert(pending.map((s) => scanToRow(s, userId)));
      if (error) throw error;
      await markScansSynced(pending.map((s) => s.id));
    }

    // Pull the account's rows back into the local store.
    const { data, error } = await supabase.from('scans').select('*');
    if (error) throw error;
    for (const row of (data as RemoteScanRow[]) ?? []) {
      await insertScan(rowToScan(row));
    }

    return { enabled: true, lastSyncedAt: new Date().toISOString(), pendingCount: 0 };
  }

  async migrateGuestData(): Promise<void> {
    await this.syncNow();
  }

  async removeScan(id: string): Promise<void> {
    const userId = await this.userId();
    if (!supabase || !userId) return;
    await supabase.from('scans').delete().eq('id', id);
  }
}
