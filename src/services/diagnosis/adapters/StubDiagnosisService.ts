// Placeholder until the on-device TFLite adapter lands. Lets the UI be built
// against the real DiagnosisResult contract now.

import type { DiagnosisResult } from '../../../core/types';
import type {
  DiagnosisCapabilities,
  DiagnosisInput,
  DiagnosisService,
} from '../DiagnosisService';

export class StubDiagnosisService implements DiagnosisService {
  readonly capabilities: DiagnosisCapabilities = {
    offline: true,
    fullOOD: false,
    calibratedConfidence: false,
  };

  async diagnose(_input: DiagnosisInput): Promise<DiagnosisResult> {
    await new Promise((r) => setTimeout(r, 400));
    return {
      status: 'ok',
      detections: [{ crop: 'Cassava', disease: 'mosaic', confidence: 0.93 }],
      routerConfidence: 0.99,
    };
  }
}
