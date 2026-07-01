import { describe, expect, it, vi } from 'vitest';

import type { TreatmentPlan } from '../../../core/types';
import type { SolutionRequest, SolutionService } from '../SolutionService';
import { HybridSolutionAdapter } from './HybridSolutionAdapter';

const req: SolutionRequest = { crop: 'maize', disease: 'x', confidence: 0.9, locale: 'en' };

function plan(source: TreatmentPlan['source']): TreatmentPlan {
  return { crop: 'maize', disease: 'x', summary: 's', steps: [], prevention: [], source, locale: 'en' };
}

describe('HybridSolutionAdapter', () => {
  it('returns the online result when online succeeds', async () => {
    const online: SolutionService = { isOnline: true, getTreatment: vi.fn().mockResolvedValue(plan('online-llm')) };
    const offline: SolutionService = { isOnline: false, getTreatment: vi.fn().mockResolvedValue(plan('offline-kb')) };
    const hybrid = new HybridSolutionAdapter(online, offline);

    const result = await hybrid.getTreatment(req);

    expect(result.source).toBe('online-llm');
    expect(offline.getTreatment).not.toHaveBeenCalled();
  });

  it('falls back to the offline KB when online throws', async () => {
    const online: SolutionService = { isOnline: true, getTreatment: vi.fn().mockRejectedValue(new Error('offline')) };
    const offline: SolutionService = { isOnline: false, getTreatment: vi.fn().mockResolvedValue(plan('offline-kb')) };
    const hybrid = new HybridSolutionAdapter(online, offline);

    const result = await hybrid.getTreatment(req);

    expect(result.source).toBe('offline-kb');
    expect(offline.getTreatment).toHaveBeenCalledOnce();
  });
});
