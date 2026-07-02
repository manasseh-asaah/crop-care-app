import { describe, expect, it } from 'vitest';

import { BLUR_SHARPNESS, DARK_MEAN_LUMA, scorePixels, verdictFor } from './score';

function rgbaFrame(size: number, pixel: (x: number, y: number) => number): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const v = pixel(x, y);
      const p = (y * size + x) * 4;
      data[p] = v;
      data[p + 1] = v;
      data[p + 2] = v;
      data[p + 3] = 255;
    }
  }
  return data;
}

describe('scorePixels', () => {
  it('scores a flat frame as zero sharpness', () => {
    const { meanLuma, sharpness } = scorePixels(rgbaFrame(16, () => 128), 16, 16);
    expect(meanLuma).toBeCloseTo(128, 0);
    expect(sharpness).toBe(0);
  });

  it('scores a checkerboard as very sharp', () => {
    const { sharpness } = scorePixels(rgbaFrame(16, (x, y) => ((x + y) % 2 === 0 ? 30 : 220)), 16, 16);
    expect(sharpness).toBeGreaterThan(BLUR_SHARPNESS * 10);
  });

  it('scores a night shot as dark', () => {
    const { meanLuma } = scorePixels(rgbaFrame(16, (x) => (x % 4) * 5), 16, 16);
    expect(meanLuma).toBeLessThan(DARK_MEAN_LUMA);
  });
});

describe('verdictFor', () => {
  it('flags darkness before blur', () => {
    expect(verdictFor(10, 0)).toBe('too-dark');
  });

  it('flags a bright but featureless frame as blurry', () => {
    expect(verdictFor(120, 2)).toBe('too-blurry');
  });

  it('passes a bright, detailed frame', () => {
    expect(verdictFor(120, 400)).toBe('ok');
  });
});
