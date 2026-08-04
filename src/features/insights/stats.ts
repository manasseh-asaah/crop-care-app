// Farm insights derived from the user's own scan history. Pure functions so the
// math is unit-testable; the screen only formats what this returns.

import type { Severity } from '@/core/theme/tokens';
import type { Scan } from '@/core/types';

import { summarize } from '../diagnosis/content';

export interface TrendRow {
  key: string;
  name: string;
  nameKey: string; // i18n key under `kbNames.*`
  crop: string;
  cropKey: string; // i18n key under `crops.*`
  cases: number;
  delta: number; // vs the previous window of equal length
  severity: Severity;
}

export type InsightAction =
  | { type: 'humidity' }
  | { type: 'trendUp'; crop: string; cropKey: string; name: string; nameKey: string; cases: number }
  | { type: 'monitor'; crop: string; cropKey: string; name: string; nameKey: string; cases: number };

export interface InsightsData {
  total: number; // scans in the period, incl. rejected
  healthScore: number | null; // 0-100, share of assessed scans that were healthy
  healthScoreDelta: number | null; // percentage points vs previous window
  healthyCount: number;
  healthyDelta: number | null;
  atRiskCount: number;
  atRiskDelta: number | null;
  trends: TrendRow[];
}

interface DiseaseTally {
  name: string;
  nameKey: string;
  crop: string;
  cropKey: string;
  cases: number;
  severity: Severity;
}

interface WindowStats {
  assessed: number;
  healthy: number;
  diseased: number;
  byDisease: Map<string, DiseaseTally>;
}

function statsFor(scans: Scan[]): WindowStats {
  const byDisease = new Map<string, DiseaseTally>();
  let healthy = 0;
  let diseased = 0;
  for (const scan of scans) {
    if (scan.result.detections.length === 0) continue; // rejected: nothing to assess
    const s = summarize(scan);
    if (s.severity === 'good') {
      healthy += 1;
      continue;
    }
    diseased += 1;
    const key = `${s.crop.toLowerCase()}|${s.name.toLowerCase()}`;
    const row = byDisease.get(key);
    if (row) row.cases += 1;
    else byDisease.set(key, { name: s.name, nameKey: s.nameKey, crop: s.crop, cropKey: s.cropKey, cases: 1, severity: s.severity });
  }
  return { assessed: healthy + diseased, healthy, diseased, byDisease };
}

export function computeInsights(scans: Scan[], periodDays: number, now: Date = new Date()): InsightsData {
  const windowStart = now.getTime() - periodDays * 86400000;
  const prevStart = now.getTime() - 2 * periodDays * 86400000;

  const current: Scan[] = [];
  const previous: Scan[] = [];
  for (const scan of scans) {
    const at = new Date(scan.createdAt).getTime();
    if (at >= windowStart) current.push(scan);
    else if (at >= prevStart) previous.push(scan);
  }

  const cur = statsFor(current);
  const prev = statsFor(previous);

  const score = cur.assessed > 0 ? Math.round((cur.healthy / cur.assessed) * 100) : null;
  const prevScore = prev.assessed > 0 ? Math.round((prev.healthy / prev.assessed) * 100) : null;

  const trends: TrendRow[] = [...cur.byDisease.entries()]
    .map(([key, row]) => ({
      key,
      name: row.name,
      nameKey: row.nameKey,
      crop: row.crop,
      cropKey: row.cropKey,
      cases: row.cases,
      delta: row.cases - (prev.byDisease.get(key)?.cases ?? 0),
      severity: row.severity,
    }))
    .sort((a, b) => b.cases - a.cases)
    .slice(0, 5);

  return {
    total: current.length,
    healthScore: score,
    healthScoreDelta: score != null && prevScore != null ? score - prevScore : null,
    healthyCount: cur.healthy,
    healthyDelta: prev.assessed > 0 ? cur.healthy - prev.healthy : null,
    atRiskCount: cur.diseased,
    atRiskDelta: prev.assessed > 0 ? cur.diseased - prev.diseased : null,
    trends,
  };
}

// Grounded next steps: only ever derived from the user's own data + weather,
// never invented. At most two.
export function deriveActions(data: InsightsData, highHumidity: boolean): InsightAction[] {
  const actions: InsightAction[] = [];
  const top = data.trends[0];
  if (top) {
    if (top.delta > 0) actions.push({ type: 'trendUp', crop: top.crop, cropKey: top.cropKey, name: top.name, nameKey: top.nameKey, cases: top.cases });
    else actions.push({ type: 'monitor', crop: top.crop, cropKey: top.cropKey, name: top.name, nameKey: top.nameKey, cases: top.cases });
  }
  if (highHumidity) actions.push({ type: 'humidity' });
  return actions;
}
