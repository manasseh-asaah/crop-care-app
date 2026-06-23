// Real on-device diagnosis: the TFLite cascade (router → gate → specialist/ensemble
// → gate) driven entirely by calibration.json. Confidence is the raw-softmax max
// (approximate; true calibrated confidence needs logits — a later/cloud path).

import { loadTensorflowModel, type TfliteModel } from 'react-native-fast-tflite';

import type { DiagnosisResult, Detection } from '../../../core/types';
import { preprocess } from '../../../features/scan/preprocess';
import calibrationRaw from '../calibration.json';
import { MODEL_REQUIRES, type Calibration } from '../models';
import type { DiagnosisCapabilities, DiagnosisInput, DiagnosisService } from '../DiagnosisService';

const calibration = calibrationRaw as unknown as Calibration;

function argmax(probs: Float32Array): { index: number; confidence: number } {
  let index = 0;
  for (let i = 1; i < probs.length; i++) if (probs[i] > probs[index]) index = i;
  return { index, confidence: probs[index] };
}

function averageProbs(all: Float32Array[]): Float32Array {
  const out = new Float32Array(all[0].length);
  for (const p of all) for (let i = 0; i < p.length; i++) out[i] += p[i];
  for (let i = 0; i < out.length; i++) out[i] /= all.length;
  return out;
}

// Calibrated confidence per calibration.json: softmax(logits / T). The model only
// exposes softmax probs, but softmax(log(p) / T) === softmax(logits / T) (the
// constant cancels), so we recover it from probabilities. T < 1 sharpens.
function calibrate(probs: Float32Array, temperature: number): Float32Array {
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

export class OnDeviceTFLiteAdapter implements DiagnosisService {
  readonly capabilities: DiagnosisCapabilities = {
    offline: true,
    fullOOD: false, // Mahalanobis gate is cloud-only
    calibratedConfidence: false, // raw softmax; logit/temperature calibration is later
  };

  private readonly loaded = new Map<string, TfliteModel>();

  private async model(key: string): Promise<TfliteModel> {
    let m = this.loaded.get(key);
    if (!m) {
      m = await loadTensorflowModel(MODEL_REQUIRES[calibration.models[key].tflite_file], []);
      this.loaded.set(key, m);
    }
    return m;
  }

  private async run(key: string, input: Float32Array): Promise<Float32Array> {
    const model = await this.model(key);
    const outputs = await model.run([input.buffer as ArrayBuffer]);
    return new Float32Array(outputs[0]);
  }

  async diagnose({ uri }: DiagnosisInput): Promise<DiagnosisResult> {
    try {
      // 1. Router — which crop (or "Other").
      const router = calibration.models.router;
      const routerProbs = calibrate(await this.run('router', await preprocess(uri, router.input_size)), router.temperature);
      const r = argmax(routerProbs);
      const cropLabel = router.class_names[r.index];

      if (cropLabel === calibration.other_class_label) {
        return { status: 'rejected', detections: [], reason: 'other', routerConfidence: r.confidence };
      }
      if (r.confidence < calibration.router_confidence_threshold) {
        return { status: 'uncertain', detections: [], reason: 'low-router-confidence', routerConfidence: r.confidence };
      }

      // 2. Specialist (single model) or ensemble (run all members, average).
      const cropKey = cropLabel.toLowerCase();
      const ensemble = calibration.ensembles[cropKey];
      let classNames: string[];
      let probs: Float32Array;

      if (ensemble) {
        const inputSize = calibration.models[ensemble[0]].input_size;
        classNames = calibration.models[ensemble[0]].class_names;
        const input = await preprocess(uri, inputSize);
        probs = averageProbs(
          await Promise.all(ensemble.map(async (m) => calibrate(await this.run(m, input), calibration.models[m].temperature))),
        );
      } else {
        const spec = calibration.models[cropKey];
        classNames = spec.class_names;
        probs = calibrate(await this.run(cropKey, await preprocess(uri, spec.input_size)), spec.temperature);
      }

      const s = argmax(probs);
      const detection: Detection = { crop: cropLabel, disease: classNames[s.index], confidence: s.confidence };

      if (s.confidence < calibration.specialist_confidence_threshold) {
        return { status: 'uncertain', detections: [detection], reason: 'low-specialist-confidence', routerConfidence: r.confidence };
      }
      return { status: 'ok', detections: [detection], routerConfidence: r.confidence };
    } catch {
      return { status: 'error', detections: [], reason: 'inference-failed' };
    }
  }
}
