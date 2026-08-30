import { describe, expect, it } from 'vitest';

import type { Scan } from '@/core/types';

import { bucketDaysFor, computeInsights, deriveActions } from './stats';

const NOW = new Date('2026-07-01T12:00:00Z');

function scan(daysAgo: number, crop: string, disease: string): Scan {
  return {
    id: `${crop}-${disease}-${daysAgo}-${Math.random()}`,
    createdAt: new Date(NOW.getTime() - daysAgo * 86400000).toISOString(),
    imageUri: 'file://x.jpg',
    result: { status: 'ok', detections: [{ crop, disease, confidence: 0.9 }] },
    synced: false,
  };
}

function rejected(daysAgo: number): Scan {
  return {
    id: `rejected-${daysAgo}-${Math.random()}`,
    createdAt: new Date(NOW.getTime() - daysAgo * 86400000).toISOString(),
    imageUri: 'file://x.jpg',
    result: { status: 'rejected', detections: [], reason: 'not a supported leaf' },
    synced: false,
  };
}

describe('computeInsights', () => {
  it('returns empty data when there are no scans in the period', () => {
    const d = computeInsights([scan(20, 'maize', 'healthy')], 7, NOW);
    expect(d.total).toBe(0);
    expect(d.healthScore).toBeNull();
    expect(d.trends).toHaveLength(0);
  });

  it('computes the health score as the healthy share of assessed scans', () => {
    const scans = [scan(1, 'maize', 'healthy'), scan(2, 'maize', 'healthy'), scan(3, 'cassava', 'mosaic'), scan(4, 'tomato', 'leaf_blight')];
    const d = computeInsights(scans, 7, NOW);
    expect(d.healthScore).toBe(50);
    expect(d.healthyCount).toBe(2);
    expect(d.atRiskCount).toBe(2);
  });

  it('excludes rejected scans from the score but counts them in the total', () => {
    const d = computeInsights([scan(1, 'maize', 'healthy'), rejected(1)], 7, NOW);
    expect(d.total).toBe(2);
    expect(d.healthScore).toBe(100);
  });

  it('groups disease trends and computes deltas against the previous window', () => {
    const scans = [
      scan(1, 'cassava', 'mosaic'),
      scan(2, 'cassava', 'mosaic'),
      scan(10, 'cassava', 'mosaic'), // previous window (7-day period)
    ];
    const d = computeInsights(scans, 7, NOW);
    expect(d.trends).toHaveLength(1);
    expect(d.trends[0].cases).toBe(2);
    expect(d.trends[0].delta).toBe(1);
  });

  it('hides deltas when the previous window has no assessed scans', () => {
    const d = computeInsights([scan(1, 'maize', 'healthy')], 7, NOW);
    expect(d.healthScoreDelta).toBeNull();
    expect(d.healthyDelta).toBeNull();
  });
});

describe('deriveActions', () => {
  it('flags a rising disease first', () => {
    const d = computeInsights([scan(1, 'cassava', 'mosaic'), scan(2, 'cassava', 'mosaic')], 7, NOW);
    const actions = deriveActions(d, false);
    expect(actions[0].type).toBe('trendUp');
  });

  it('adds the humidity alert and returns nothing without data or humidity', () => {
    expect(deriveActions(computeInsights([], 7, NOW), true)).toEqual([{ type: 'humidity' }]);
    expect(deriveActions(computeInsights([], 7, NOW), false)).toEqual([]);
  });
});

describe('health series', () => {
  it('gives a 7-day period one bucket per day, oldest first', () => {
    const d = computeInsights([scan(1, 'maize', 'healthy')], 7, NOW);
    expect(bucketDaysFor(7)).toBe(1);
    expect(d.series).toHaveLength(7);
    const starts = d.series.map((p) => new Date(p.startsAt).getTime());
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
  });

  it('buckets longer periods so the count stays readable', () => {
    expect(computeInsights([], 30, NOW).series).toHaveLength(6);
    expect(computeInsights([], 90, NOW).series).toHaveLength(6);
  });

  it('scores a bucket by its own scans', () => {
    // Two scans on the same day: one healthy, one not.
    const d = computeInsights([scan(1, 'maize', 'healthy'), scan(1, 'cassava', 'mosaic')], 7, NOW);
    const scored = d.series.filter((p) => p.score != null);
    expect(scored).toHaveLength(1);
    expect(scored[0].score).toBe(50);
    expect(scored[0].assessed).toBe(2);
  });

  it('leaves an unscanned bucket null rather than zero', () => {
    // A zero would read as "everything was diseased that day", which is a lie.
    const d = computeInsights([scan(1, 'maize', 'healthy')], 7, NOW);
    const empty = d.series.filter((p) => p.assessed === 0);
    expect(empty.length).toBe(6);
    for (const p of empty) expect(p.score).toBeNull();
  });

  it('ignores rejected scans, which assess nothing', () => {
    const d = computeInsights([rejected(1), rejected(2)], 7, NOW);
    expect(d.series.every((p) => p.score === null && p.assessed === 0)).toBe(true);
  });
});

describe('byCrop', () => {
  it('reports the diseased share per crop, worst first', () => {
    const scans = [
      scan(1, 'cassava', 'mosaic'),
      scan(1, 'cassava', 'mosaic'),
      scan(2, 'maize', 'healthy'),
      scan(2, 'maize', 'healthy'),
      scan(3, 'maize', 'leaf_blight'),
    ];
    const d = computeInsights(scans, 7, NOW);
    expect(d.byCrop.map((r) => [r.crop.toLowerCase(), r.share, r.assessed, r.diseased])).toEqual([
      ['cassava', 100, 2, 2],
      ['maize', 33, 3, 1],
    ]);
  });

  it('breaks a share tie on how much the crop was actually scanned', () => {
    const scans = [scan(1, 'cocoa', 'healthy'), scan(1, 'tomato', 'healthy'), scan(2, 'tomato', 'healthy')];
    const d = computeInsights(scans, 7, NOW);
    expect(d.byCrop[0].crop.toLowerCase()).toBe('tomato');
  });

  it('leaves out crops with nothing assessed', () => {
    const d = computeInsights([rejected(1)], 7, NOW);
    expect(d.byCrop).toHaveLength(0);
  });
});
