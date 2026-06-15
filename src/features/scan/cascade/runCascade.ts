// Cascade orchestration: router -> gates -> specialist (+ensemble average).
// Ported from cascade.py. No native deps so it's unit-testable with a fake runner.
// Router-confidence and "Other" gates run here; the Mahalanobis gate is cloud-only.

import type { DiagnosisResult } from '../../../core/types';
import type { CalibrationManifest } from './manifest';

export interface ModelRunner {
  run(modelKey: string, imageUri: string, inputSize: number): Promise<number[]>;
}

export function argmax(probs: number[]): { index: number; value: number } {
  let index = 0;
  let value = -Infinity;
  for (let i = 0; i < probs.length; i++) {
    if (probs[i] > value) {
      value = probs[i];
      index = i;
    }
  }
  return { index, value };
}

export function averageProbs(probsList: number[][]): number[] {
  const n = probsList.length;
  if (n === 0) return [];
  const len = probsList[0].length;
  const out = new Array<number>(len).fill(0);
  for (const p of probsList) {
    for (let i = 0; i < len; i++) out[i] += p[i];
  }
  for (let i = 0; i < len; i++) out[i] /= n;
  return out;
}

const ROUTER_KEY = 'router';

export async function runCascade(
  imageUri: string,
  manifest: CalibrationManifest,
  runner: ModelRunner,
): Promise<DiagnosisResult> {
  const routerMeta = manifest.models[ROUTER_KEY];
  if (!routerMeta) {
    return { status: 'error', detections: [], reason: 'router missing from manifest' };
  }

  // Step 1 — router
  const routerProbs = await runner.run(ROUTER_KEY, imageUri, routerMeta.input_size);
  const { index: rIdx, value: routerConfidence } = argmax(routerProbs);
  const topClass = routerMeta.class_names[rIdx];

  // Gate 1 — low router confidence
  if (routerConfidence < manifest.router_confidence_threshold) {
    return {
      status: 'uncertain',
      detections: [],
      reason: 'low router confidence',
      routerConfidence,
    };
  }

  // Gate 2 — "Other" (not a recognised crop)
  if (topClass.toLowerCase() === manifest.other_class_label.toLowerCase()) {
    return {
      status: 'rejected',
      detections: [],
      reason: 'not a recognised crop',
      routerConfidence,
    };
  }

  // Step 2 — specialist (single model or ensemble average)
  const cropKey = topClass.toLowerCase();
  const memberKeys = manifest.ensembles[cropKey] ?? [cropKey];

  const probsList: number[][] = [];
  let classNames: string[] = [];
  for (const key of memberKeys) {
    const meta = manifest.models[key];
    if (!meta) {
      return {
        status: 'error',
        detections: [],
        reason: `no specialist model for "${topClass}"`,
        routerConfidence,
      };
    }
    probsList.push(await runner.run(key, imageUri, meta.input_size));
    classNames = meta.class_names;
  }

  const diseaseProbs = averageProbs(probsList);
  const { index: dIdx, value: diseaseConfidence } = argmax(diseaseProbs);
  const disease = classNames[dIdx] ?? `class_${dIdx}`;

  // Gate 3 — specialist below threshold => best guess, but flagged uncertain
  if (diseaseConfidence < manifest.specialist_confidence_threshold) {
    return {
      status: 'uncertain',
      detections: [{ crop: topClass, disease, confidence: diseaseConfidence }],
      reason: 'specialist confidence below threshold',
      routerConfidence,
    };
  }

  return {
    status: 'ok',
    detections: [{ crop: topClass, disease, confidence: diseaseConfidence }],
    routerConfidence,
  };
}
