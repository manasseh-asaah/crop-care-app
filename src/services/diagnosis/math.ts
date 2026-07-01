// Pure inference math for the cascade. No native deps, so it is unit-testable.

export function argmax(probs: Float32Array): { index: number; confidence: number } {
  let index = 0;
  for (let i = 1; i < probs.length; i++) if (probs[i] > probs[index]) index = i;
  return { index, confidence: probs[index] };
}

export function averageProbs(all: Float32Array[]): Float32Array {
  const out = new Float32Array(all[0].length);
  for (const p of all) for (let i = 0; i < p.length; i++) out[i] += p[i];
  for (let i = 0; i < out.length; i++) out[i] /= all.length;
  return out;
}

// Calibrated confidence per calibration.json: softmax(logits / T). The model only
// exposes softmax probs, but softmax(log(p) / T) === softmax(logits / T) (the constant
// cancels), so we recover it from probabilities. T < 1 sharpens.
export function calibrate(probs: Float32Array, temperature: number): Float32Array {
  const out = new Float32Array(probs.length);
  let max = -Infinity;
  for (let i = 0; i < probs.length; i++) {
    out[i] = Math.log(Math.max(probs[i], 1e-9)) / temperature;
    if (out[i] > max) max = out[i];
  }
  let sum = 0;
  for (let i = 0; i < probs.length; i++) {
    out[i] = Math.exp(out[i] - max);
    sum += out[i];
  }
  for (let i = 0; i < probs.length; i++) out[i] /= sum;
  return out;
}
