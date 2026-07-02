import { describe, expect, it } from 'vitest';

import type { Scan } from '@/core/types';

import { deriveAlerts } from './alerts';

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

describe('deriveAlerts', () => {
  it('returns nothing when the farm is calm', () => {
    expect(deriveAlerts([scan(1, 'maize', 'healthy')], { humidity: 60 }, NOW)).toEqual([]);
  });

  it('raises a humidity alert at the threshold', () => {
    const alerts = deriveAlerts([], { humidity: 85 }, NOW);
    expect(alerts).toEqual([{ kind: 'humidity', humidity: 85 }]);
  });

  it('raises a trend alert only for rising diseases', () => {
    const rising = [scan(1, 'cassava', 'mosaic'), scan(2, 'cassava', 'mosaic')];
    const alerts = deriveAlerts(rising, undefined, NOW);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].kind).toBe('trend');

    // Same counts in both windows: not rising, no alert.
    const flat = [scan(1, 'cassava', 'mosaic'), scan(10, 'cassava', 'mosaic')];
    expect(deriveAlerts(flat, undefined, NOW)).toEqual([]);
  });

  it('missing weather never produces a humidity alert', () => {
    expect(deriveAlerts([], undefined, NOW)).toEqual([]);
  });
});
