// Bundled, agronomist-reviewable treatment knowledge base, keyed by
// `<crop>-<disease>`. The offline adapter grounds every plan in these entries;
// the online LLM adapter (later) personalises them without inventing treatment.

export interface TreatmentEntry {
  summary: string;
  steps: string[];
  prevention: string[];
}

export const TREATMENT_KB: Record<string, TreatmentEntry> = {
  'cassava-mosaic': {
    summary: 'Cassava mosaic is viral and spread by whiteflies — act early to protect tuber yield.',
    steps: [
      'Remove and destroy infected plants',
      'Plant resistant or certified clean cuttings',
      'Control whiteflies with recommended measures',
      'Never replant from infected stems',
    ],
    prevention: [
      'Source cuttings from certified clean stock',
      'Scout weekly for whiteflies and early mottling',
      'Keep fields weed-free to cut whitefly hosts',
    ],
  },
  'maize-leaf-spot': {
    summary: 'A fungal leaf spot that reduces photosynthesis — manage to limit spread across the block.',
    steps: [
      'Apply a suitable fungicide if severity is high',
      'Rotate with non-host crops',
      'Improve plant spacing for airflow',
      'Clear and bury crop residue after harvest',
    ],
    prevention: [
      'Rotate maize with legumes or other non-hosts',
      'Avoid overhead watering late in the day',
      'Use tolerant varieties where available',
    ],
  },
  'tomato-healthy': {
    summary: 'No disease detected — keep up good practices to stay ahead of early blight.',
    steps: [
      'Keep monitoring weekly',
      'Maintain consistent watering',
      'Watch for early blight in humid spells',
    ],
    prevention: [
      'Mulch to keep soil moisture even',
      'Stake plants for airflow',
      'Remove lower leaves touching the soil',
    ],
  },
};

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
