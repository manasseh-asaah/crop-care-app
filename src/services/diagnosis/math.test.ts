import { describe, expect, it } from 'vitest';

import { argmax, averageProbs, calibrate } from './math';

describe('argmax', () => {
  it('returns the index and value of the max', () => {
    const r = argmax(new Float32Array([0.1, 0.7, 0.2]));
    expect(r.index).toBe(1);
    expect(r.confidence).toBeCloseTo(0.7);
  });

  it('returns the first index on a tie', () => {
    expect(argmax(new Float32Array([0.5, 0.5])).index).toBe(0);
  });
});

describe('averageProbs', () => {
  it('averages element-wise across ensemble members', () => {
    const out = averageProbs([new Float32Array([0.2, 0.8]), new Float32Array([0.4, 0.6])]);
    expect(out[0]).toBeCloseTo(0.3);
    expect(out[1]).toBeCloseTo(0.7);
  });
});

describe('calibrate', () => {
  const probs = new Float32Array([0.1, 0.6, 0.3]);

  it('produces a valid probability distribution that sums to 1', () => {
    const sum = calibrate(probs, 1.5).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 5);
  });

  it('never changes the predicted class', () => {
    const winner = argmax(probs).index;
    expect(argmax(calibrate(probs, 0.5)).index).toBe(winner);
    expect(argmax(calibrate(probs, 2.0)).index).toBe(winner);
  });

  it('sharpens with T < 1 and softens with T > 1', () => {
    const top = argmax(probs).index;
    expect(calibrate(probs, 0.5)[top]).toBeGreaterThan(probs[top]);
    expect(calibrate(probs, 2.0)[top]).toBeLessThan(probs[top]);
  });
});
