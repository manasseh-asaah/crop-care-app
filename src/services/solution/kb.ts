// Treatment knowledge, derived from the agronomic knowledge base
// (src/services/diagnosis/knowledge.json), keyed by `<crop>-<disease>`.

import knowledge from '@/services/diagnosis/knowledge.json';

export interface TreatmentEntry {
  summary: string;
  steps: string[];
  prevention: string[];
}

export const TREATMENT_KB = knowledge as unknown as Record<string, TreatmentEntry>;

export const TREATMENT_HEALTHY: TreatmentEntry = {
  summary: 'No disease detected — the leaf looks healthy. Keep monitoring and maintain good practices.',
  steps: [
    'Keep scouting weekly for early signs',
    'Maintain consistent watering and nutrition',
    'Keep the field clean and weed-free',
  ],
  prevention: [
    'Rotate crops between seasons',
    'Use certified, disease-free planting material',
    'Keep good spacing for airflow',
  ],
};

export const TREATMENT_FALLBACK: TreatmentEntry = {
  summary: 'Isolate affected plants and monitor closely while detailed advice is prepared.',
  steps: [
    'Remove and isolate badly affected leaves',
    'Avoid working plants while wet to limit spread',
    'Monitor daily and re-scan to track progress',
  ],
  prevention: [
    'Keep the field clean and weed-free',
    'Rotate crops between seasons',
    'Use certified, disease-free planting material',
  ],
};
