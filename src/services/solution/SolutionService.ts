// Treatment advice. Online LLM grounded in the vetted KB + offline KB fallback.

import type { EnvironmentContext, TreatmentPlan } from '../../core/types';

export interface SolutionRequest {
  crop: string;
  disease: string;
  confidence: number;
  locale: string;
  context?: EnvironmentContext;
}

export interface SolutionService {
  getTreatment(req: SolutionRequest): Promise<TreatmentPlan>;
  readonly isOnline: boolean;
}
