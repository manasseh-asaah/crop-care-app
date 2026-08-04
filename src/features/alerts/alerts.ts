// The alerts the bell points at. Derived live from the user's own scans and
// today's weather - grounded, never invented, no push infrastructure needed yet.

import type { EnvironmentContext, Scan } from '@/core/types';

import { computeInsights } from '../insights/stats';

export const HUMIDITY_ALERT_THRESHOLD = 80;

export type FarmAlert =
  | { kind: 'humidity'; humidity: number }
  | { kind: 'trend'; crop: string; cropKey: string; name: string; nameKey: string; cases: number; delta: number };

export function deriveAlerts(scans: Scan[], weather?: EnvironmentContext, now: Date = new Date()): FarmAlert[] {
  const alerts: FarmAlert[] = [];
  const humidity = weather?.humidity;
  if (humidity != null && humidity >= HUMIDITY_ALERT_THRESHOLD) {
    alerts.push({ kind: 'humidity', humidity });
  }
  for (const t of computeInsights(scans, 7, now).trends) {
    if (t.delta > 0) {
      alerts.push({ kind: 'trend', crop: t.crop, cropKey: t.cropKey, name: t.name, nameKey: t.nameKey, cases: t.cases, delta: t.delta });
    }
  }
  return alerts;
}
