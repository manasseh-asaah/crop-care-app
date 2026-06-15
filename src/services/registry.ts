// The single place adapters are wired. Features import services from here, never
// a provider SDK directly. Pass overrides in tests to inject fakes.

import type { DiagnosisService } from './diagnosis/DiagnosisService';
import { StubDiagnosisService } from './diagnosis/adapters/StubDiagnosisService';

export interface Services {
  diagnosis: DiagnosisService;
  // auth, sync, solution, weather, translation, market, feedback, analytics,
  // entitlement — wired in across later phases.
}

let services: Services | null = null;

export function initServices(overrides?: Partial<Services>): Services {
  services = {
    diagnosis: overrides?.diagnosis ?? new StubDiagnosisService(),
  };
  return services;
}

export function getServices(): Services {
  return services ?? initServices();
}
