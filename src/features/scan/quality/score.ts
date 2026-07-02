// Pure photo-quality scoring, kept free of native imports so it is unit-testable.
// Thresholds are deliberately conservative: a decent photo must never be blocked.

export type ImageVerdict = 'ok' | 'too-dark' | 'too-blurry';

export const DARK_MEAN_LUMA = 35; // 0-255 mean brightness floor
export const BLUR_SHARPNESS = 25; // mean squared neighbour luma difference floor

export function scorePixels(data: Uint8Array, width: number, height: number): { meanLuma: number; sharpness: number } {
  const luma = new Float32Array(width * height);
  let sum = 0;
  for (let p = 0, i = 0; i < luma.length; p += 4, i += 1) {
    const l = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    luma[i] = l;
    sum += l;
  }
  const meanLuma = sum / luma.length;

  let acc = 0;
  let n = 0;
  for (let y = 0; y < height - 1; y += 1) {
    for (let x = 0; x < width - 1; x += 1) {
      const i = y * width + x;
      const dx = luma[i + 1] - luma[i];
      const dy = luma[i + width] - luma[i];
      acc += dx * dx + dy * dy;
      n += 2;
    }
  }
  return { meanLuma, sharpness: n > 0 ? acc / n : 0 };
}

export function verdictFor(meanLuma: number, sharpness: number): ImageVerdict {
  if (meanLuma < DARK_MEAN_LUMA) return 'too-dark';
  if (sharpness < BLUR_SHARPNESS) return 'too-blurry';
  return 'ok';
}
