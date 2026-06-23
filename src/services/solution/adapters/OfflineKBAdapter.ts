// Offline treatment from the bundled KB. Always available; context (season /
// humidity) only adds emphasis — it never invents treatment.

import type { EnvironmentContext, TreatmentPlan } from '../../../core/types';
import { TREATMENT_FALLBACK, TREATMENT_HEALTHY, TREATMENT_KB } from '../kb';
import type { SolutionRequest, SolutionService } from '../SolutionService';

function seasonalNote(ctx?: EnvironmentContext): string | null {
  if (!ctx) return null;
  const humid = (ctx.humidity ?? 0) >= 80;
  if (ctx.season === 'rainy' || humid) {
    return ' Wet, humid conditions speed fungal spread — prioritise airflow and drainage, and avoid working plants while wet.';
  }
  if (ctx.season === 'dry') {
    return ' Dry-season stress can mask symptoms — keep watering even and re-scan after rain.';
  }
  return null;
}

export class OfflineKBAdapter implements SolutionService {
  readonly isOnline = false;

  async getTreatment(req: SolutionRequest): Promise<TreatmentPlan> {
    // Model labels use underscores (e.g. "leaf_spot"); KB keys use hyphens.
    const diseaseKey = req.disease.replace(/_/g, '-').toLowerCase();
    const healthy = diseaseKey === 'healthy';
    const entry =
      TREATMENT_KB[`${req.crop.toLowerCase()}-${diseaseKey}`] ?? (healthy ? TREATMENT_HEALTHY : TREATMENT_FALLBACK);
    const note = healthy ? null : seasonalNote(req.context);
    return {
      crop: req.crop,
      disease: req.disease,
      summary: note ? entry.summary + note : entry.summary,
      steps: entry.steps,
      prevention: entry.prevention,
      source: 'offline-kb',
      locale: req.locale,
    };
  }
}
