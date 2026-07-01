// Online, KB-grounded treatment. Sends the vetted KB entry to the Supabase Edge
// Function, which asks Gemini to personalize it for the weather. Throws on any problem
// (not configured, offline, timeout, no KB entry) so the hybrid falls back to offline.

import { config } from '@/core/config';

import type { TreatmentPlan } from '../../../core/types';
import { TREATMENT_KB } from '../kb';
import type { SolutionRequest, SolutionService } from '../SolutionService';

const TIMEOUT_MS = 8000;

export class OnlineLLMAdapter implements SolutionService {
  readonly isOnline = true;

  async getTreatment(req: SolutionRequest): Promise<TreatmentPlan> {
    if (!config.supabaseUrl || !config.supabaseAnonKey) throw new Error('online-solution-not-configured');

    const diseaseKey = req.disease.replace(/_/g, '-').toLowerCase();
    const entry = TREATMENT_KB[`${req.crop.toLowerCase()}-${diseaseKey}`];
    if (!entry) throw new Error('no-kb-entry'); // healthy / unknown -> let offline handle it

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(`${config.supabaseUrl}/functions/v1/solve`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${config.supabaseAnonKey}`,
        },
        body: JSON.stringify({
          crop: req.crop,
          disease: req.disease,
          entry,
          context: req.context,
          locale: req.locale,
        }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`solve-${res.status}`);

      const plan = await res.json();
      if (!plan?.summary || !Array.isArray(plan.steps)) throw new Error('bad-solve-response');

      return {
        crop: req.crop,
        disease: req.disease,
        summary: plan.summary,
        steps: plan.steps,
        prevention: Array.isArray(plan.prevention) ? plan.prevention : entry.prevention,
        source: 'online-llm',
        locale: req.locale,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
