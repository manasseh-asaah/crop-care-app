import { describe, expect, it } from 'vitest';

import type { Scan } from '@/core/types';

import { computeInsights, deriveActions } from './stats';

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
