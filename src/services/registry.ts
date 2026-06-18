// The single place adapters are wired. Features import services from here, never
// a provider SDK directly. Pass overrides in tests to inject fakes.

import type { DiagnosisService } from './diagnosis/DiagnosisService';
import { StubDiagnosisService } from './diagnosis/adapters/StubDiagnosisService';
import { LocalFeedbackAdapter } from './feedback/adapters/LocalFeedbackAdapter';
import type { FeedbackService } from './feedback/FeedbackService';

export interface Services {
  diagnosis: DiagnosisService;
  feedback: FeedbackService;
  // auth, sync, solution, weather, translation, market, analytics,
  // entitlement — wired in across later phases.
}

let services: Services | null = null;

export function initServices(overrides?: Partial<Services>): Services {
  services = {
    diagnosis: overrides?.diagnosis ?? new StubDiagnosisService(),
    feedback: overrides?.feedback ?? new LocalFeedbackAdapter(),
  };
  return services;
}

export function getServices(): Services {
  return services ?? initServices();
}
