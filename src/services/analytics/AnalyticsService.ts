// Privacy-respecting product analytics. No PII.

export interface AnalyticsService {
  track(event: string, props?: Record<string, string | number | boolean>): void;
  screen(name: string): void;
  setEnabled(enabled: boolean): void;
}
