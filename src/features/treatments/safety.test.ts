import { describe, expect, it } from 'vitest';

import type { Treatment } from '@/core/types';

import { cropSafety, hoursToReEntry, treatedRecently, waitingCrops } from './safety';

const NOW = new Date('2026-08-04T12:00:00Z');

function treatment(partial: Partial<Treatment> & { daysAgo: number; crop: string }): Treatment {
  const { daysAgo, ...rest } = partial;
  return {
    id: `t-${daysAgo}-${Math.random()}`,
    createdAt: NOW.toISOString(),
    appliedAt: new Date(NOW.getTime() - daysAgo * 86400000).toISOString(),
    product: 'Test product',
    synced: false,
    ...rest,
  };
}

describe('cropSafety', () => {
  it('counts whole days left in the pre-harvest interval', () => {
    const t = treatment({ daysAgo: 4, crop: 'tomato', preHarvestDays: 14 });
    const [s] = cropSafety([t], NOW);
    expect(s.state).toBe('waiting');
    expect(s.daysToHarvest).toBe(10);
    expect(s.blocking?.id).toBe(t.id);
  });

  it('is safe once the interval has passed', () => {
    const t = treatment({ daysAgo: 20, crop: 'tomato', preHarvestDays: 14 });
    expect(cropSafety([t], NOW)[0].state).toBe('safe');
  });

  it('is safe on the exact day the interval elapses', () => {
    const t = treatment({ daysAgo: 14, crop: 'tomato', preHarvestDays: 14 });
    expect(cropSafety([t], NOW)[0].state).toBe('safe');
  });

  it('the longest outstanding interval holds the crop back', () => {
    const short = treatment({ daysAgo: 1, crop: 'cocoa', preHarvestDays: 3 });
    const long = treatment({ daysAgo: 1, crop: 'cocoa', preHarvestDays: 21 });
    const [s] = cropSafety([short, long], NOW);
    expect(s.daysToHarvest).toBe(20);
    expect(s.blocking?.id).toBe(long.id);
  });

  it('a cleared interval does not mask an outstanding one', () => {
    const cleared = treatment({ daysAgo: 30, crop: 'maize', preHarvestDays: 7 });
    const active = treatment({ daysAgo: 2, crop: 'maize', preHarvestDays: 10 });
    const [s] = cropSafety([cleared, active], NOW);
    expect(s.state).toBe('waiting');
    expect(s.daysToHarvest).toBe(8);
  });

  it('reports unknown rather than safe when the label period was not recorded', () => {
    const t = treatment({ daysAgo: 2, crop: 'cassava' });
    expect(cropSafety([t], NOW)[0].state).toBe('unknown');
  });

  it('stops warning about an undated application after 30 days', () => {
    const t = treatment({ daysAgo: 40, crop: 'cassava' });
    expect(cropSafety([t], NOW)[0].state).toBe('safe');
  });

  it('a known outstanding interval wins over an unknown one', () => {
    const unknown = treatment({ daysAgo: 1, crop: 'cashew' });
    const known = treatment({ daysAgo: 1, crop: 'cashew', preHarvestDays: 5 });
    const [s] = cropSafety([unknown, known], NOW);
    expect(s.state).toBe('waiting');
    expect(s.daysToHarvest).toBe(4);
  });

  it('keeps crops separate', () => {
    const all = cropSafety(
      [
        treatment({ daysAgo: 1, crop: 'tomato', preHarvestDays: 7 }),
        treatment({ daysAgo: 30, crop: 'maize', preHarvestDays: 7 }),
      ],
      NOW,
    );
    expect(all).toHaveLength(2);
    expect(all.find((s) => s.crop === 'tomato')?.state).toBe('waiting');
    expect(all.find((s) => s.crop === 'maize')?.state).toBe('safe');
  });

  it('returns nothing when there are no treatments', () => {
    expect(cropSafety([], NOW)).toEqual([]);
  });
});

describe('waitingCrops', () => {
  it('lists only crops still inside an interval', () => {
    const waiting = waitingCrops(
      [
        treatment({ daysAgo: 1, crop: 'tomato', preHarvestDays: 7 }),
        treatment({ daysAgo: 9, crop: 'maize', preHarvestDays: 7 }),
        treatment({ daysAgo: 1, crop: 'cassava' }),
      ],
      NOW,
    );
    expect(waiting.map((s) => s.crop)).toEqual(['tomato']);
  });
});

describe('hoursToReEntry', () => {
  it('counts the hours down', () => {
    const t = treatment({ daysAgo: 0, crop: 'tomato', reEntryHours: 48 });
    expect(hoursToReEntry(t, NOW)).toBe(48);
  });

  it('is zero once elapsed', () => {
    const t = treatment({ daysAgo: 3, crop: 'tomato', reEntryHours: 48 });
    expect(hoursToReEntry(t, NOW)).toBe(0);
  });

  it('is null when the label period was not recorded', () => {
    expect(hoursToReEntry(treatment({ daysAgo: 0, crop: 'tomato' }), NOW)).toBeNull();
  });
});

describe('treatedRecently', () => {
  it('matches a recent application for the crop', () => {
    const t = treatment({ daysAgo: 3, crop: 'cocoa' });
    expect(treatedRecently([t], 'cocoa', 7, NOW)).toBe(true);
  });

  it('ignores applications outside the window', () => {
    const t = treatment({ daysAgo: 10, crop: 'cocoa' });
    expect(treatedRecently([t], 'cocoa', 7, NOW)).toBe(false);
  });

  it('ignores other crops', () => {
    const t = treatment({ daysAgo: 1, crop: 'maize' });
    expect(treatedRecently([t], 'cocoa', 7, NOW)).toBe(false);
  });

  it('matches crop names case-insensitively', () => {
    const t = treatment({ daysAgo: 1, crop: 'Cocoa' });
    expect(treatedRecently([t], 'cocoa', 7, NOW)).toBe(true);
  });
});
