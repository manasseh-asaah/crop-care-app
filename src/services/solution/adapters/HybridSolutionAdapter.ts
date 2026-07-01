// Tries the online, KB-grounded LLM first and falls back to the offline KB on any
// failure (offline, timeout, not configured, healthy, no entry). Callers stay agnostic
// to which one answered, and the app always gets a usable plan.

import type { TreatmentPlan } from '../../../core/types';
import type { SolutionRequest, SolutionService } from '../SolutionService';

export class HybridSolutionAdapter implements SolutionService {
  readonly isOnline = true;

  constructor(
    private readonly online: SolutionService,
    private readonly offline: SolutionService,
  ) {}

  async getTreatment(req: SolutionRequest): Promise<TreatmentPlan> {
    try {
      return await this.online.getTreatment(req);
    } catch {
      return this.offline.getTreatment(req);
    }
  }
}
