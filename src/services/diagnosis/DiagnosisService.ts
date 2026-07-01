// Port for running the disease cascade. Adapters: on-device TFLite (MVP), cloud (premium).

import type { DiagnosisResult } from '../../core/types';

export interface DiagnosisInput {
  uri: string;
}

export interface DiagnosisCapabilities {
  offline: boolean;
  fullOOD: boolean;
  calibratedConfidence: boolean;
}

export interface DiagnosisService {
  diagnose(input: DiagnosisInput): Promise<DiagnosisResult>;
  readonly capabilities: DiagnosisCapabilities;
}
