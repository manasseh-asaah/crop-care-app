// On-device analytics sink: privacy-respecting, no network, no PII. Keeps a small
// in-memory ring buffer for debugging; swap for a real provider later.

import type { AnalyticsService } from '../AnalyticsService';

interface LoggedEvent {
  event: string;
  props?: Record<string, string | number | boolean>;
  ts: number;
}

const MAX_EVENTS = 100;

export class LocalAnalyticsAdapter implements AnalyticsService {
  private enabled = true;
  private readonly buffer: LoggedEvent[] = [];

  track(event: string, props?: Record<string, string | number | boolean>): void {
    if (!this.enabled) return;
    this.buffer.push({ event, props, ts: Date.now() });
    if (this.buffer.length > MAX_EVENTS) this.buffer.shift();
    if (__DEV__) console.log('[analytics]', event, props ?? {});
  }

  screen(name: string): void {
    this.track('screen_view', { name });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  // Debug helper (not part of the port): recent events for an in-app inspector.
  recent(): readonly LoggedEvent[] {
    return this.buffer;
  }
}
