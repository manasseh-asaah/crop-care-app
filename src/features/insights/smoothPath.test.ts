// The curve plots a percentage, so the only property that really matters is
// that it never wanders outside the values it was given.

import { describe, expect, it } from 'vitest';

import { closedPath, smoothPath, type Pt } from './smoothPath';

// Every coordinate the path mentions, so a control point cannot sneak out of range.
function allY(d: string): number[] {
  return [...d.matchAll(/[ML C]?(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => Number(m[2]));
}

describe('smoothPath', () => {
  it('is empty for no points', () => {
    expect(smoothPath([])).toBe('');
  });

  it('is a bare move for a single point', () => {
    expect(smoothPath([{ x: 3, y: 4 }])).toBe('M3,4');
  });

  it('draws a cubic through two points', () => {
    expect(smoothPath([{ x: 0, y: 0 }, { x: 10, y: 10 }])).toContain('C');
  });

  it('never overshoots a peak, so health can never plot above 100%', () => {
    // A spike is exactly where a cardinal spline bulges past the data.
    const pts: Pt[] = [
      { x: 0, y: 100 },
      { x: 10, y: 100 },
      { x: 20, y: 0 },
      { x: 30, y: 100 },
      { x: 40, y: 100 },
    ];
    const ys = allY(smoothPath(pts));
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
  });

  it('never dips below the range between two equal points', () => {
    const ys = allY(smoothPath([{ x: 0, y: 50 }, { x: 10, y: 50 }, { x: 20, y: 50 }]));
    expect(new Set(ys)).toEqual(new Set([50]));
  });

  it('stays inside the range on a jagged run', () => {
    const pts: Pt[] = [
      { x: 0, y: 20 },
      { x: 10, y: 80 },
      { x: 20, y: 30 },
      { x: 30, y: 90 },
      { x: 40, y: 10 },
    ];
    const ys = allY(smoothPath(pts));
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(10);
    expect(Math.max(...ys)).toBeLessThanOrEqual(90);
  });

  it('survives two points sharing an x without dividing by zero', () => {
    const d = smoothPath([{ x: 5, y: 10 }, { x: 5, y: 40 }]);
    expect(d).not.toContain('NaN');
  });
});

describe('closedPath', () => {
  it('returns nothing to fill for fewer than two points', () => {
    expect(closedPath([{ x: 0, y: 0 }], 100)).toBeNull();
  });

  it('closes down to the baseline and back', () => {
    const d = closedPath([{ x: 0, y: 10 }, { x: 10, y: 20 }], 100);
    expect(d).toContain('L10,100');
    expect(d).toContain('L0,100');
    expect(d?.endsWith('Z')).toBe(true);
  });
});
