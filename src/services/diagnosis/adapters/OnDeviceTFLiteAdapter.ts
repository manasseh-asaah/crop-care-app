// On-device diagnosis using the TFLite cascade driven by calibration.json.
// Confidence is temperature-calibrated (logit/T then re-softmax) per calibration.json.

import { loadTensorflowModel, type TfliteModel } from 'react-native-fast-tflite';

import type { DiagnosisResult, Detection } from '../../../core/types';
import { crash } from '../../../lib/crash';
import { preprocess } from '../../../features/scan/preprocess';
import calibrationRaw from '../calibration.json';
import { argmax, averageProbs, calibrate } from '../math';
import { MODEL_REQUIRES, type Calibration } from '../models';
import type { DiagnosisCapabilities, DiagnosisInput, DiagnosisService } from '../DiagnosisService';

const calibration = calibrationRaw as unknown as Calibration;

export class OnDeviceTFLiteAdapter implements DiagnosisService {
  readonly capabilities: DiagnosisCapabilities = {
    offline: true,
    fullOOD: false, // Mahalanobis gate is cloud-only
    calibratedConfidence: true, // temperature scaling applied on every path (see math.calibrate)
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

  // Preload the router during startup so the first scan doesn't pay model-load latency.
  async warmup(): Promise<void> {
    await this.model('router');
  }

  async diagnose({ uri }: DiagnosisInput): Promise<DiagnosisResult> {
    try {
      // Router picks the crop, or rejects as "Other".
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

      // Specialist, or an ensemble that averages all members.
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
    } catch (e) {
      crash.captureException(e, { where: 'diagnose' });
      return { status: 'error', detections: [], reason: 'inference-failed' };
    }
  }
}
