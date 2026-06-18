// Placeholder treatment prose + display mapping for a diagnosis, keyed by
// `<crop>-<disease>`. The diagnosis itself is real (DiagnosisResult); real
// weather-aware treatment arrives with SolutionService in Phase 3.

import type { Severity } from '@/core/theme/tokens';
import type { Scan } from '@/core/types';

export interface DiseaseContent {
  emoji: string;
  name: string;
  scientific: string;
  severity: 'High' | 'Moderate' | 'Good';
  description: string;
  symptoms: string[];
  recommendations: string[];
}

export const CONTENT: Record<string, DiseaseContent> = {
  'cassava-mosaic': {
    emoji: '🌿', name: 'Cassava Mosaic Disease', scientific: 'Begomovirus spp.', severity: 'High',
    description: 'A viral disease spread by whiteflies that mottles and distorts leaves, cutting into tuber yield if left unchecked.',
    symptoms: ['Yellow-green mosaic patterns on leaves', 'Leaf distortion and curling', 'Stunted growth', 'Reduced root size'],
    recommendations: ['Remove and destroy infected plants', 'Plant resistant or certified clean cuttings', 'Control whiteflies', 'Never replant from infected stems'],
  },
  'maize-leaf-spot': {
    emoji: '🌽', name: 'Maize Leaf Spot', scientific: 'Cercospora zeae-maydis', severity: 'Moderate',
    description: 'A fungal disease causing long grey-brown lesions that reduce the leaf area available for photosynthesis.',
    symptoms: ['Long rectangular grey lesions', 'Lesions run parallel to veins', 'Premature drying of leaves'],
    recommendations: ['Apply a suitable fungicide if severe', 'Rotate with non-host crops', 'Improve spacing for airflow', 'Clear crop residue after harvest'],
  },
  'tomato-healthy': {
    emoji: '🍅', name: 'Healthy', scientific: '—', severity: 'Good',
    description: 'No disease detected — this tomato leaf looks healthy. Keep up the good practices.',
    symptoms: ['Even green colour', 'No spots or lesions', 'Firm, intact leaf'],
    recommendations: ['Keep monitoring weekly', 'Maintain consistent watering', 'Watch for early blight in humid spells'],
  },
};

export const FALLBACK: DiseaseContent = {
  emoji: '🌱', name: 'Diagnosis', scientific: '—', severity: 'Moderate',
  description: 'Detailed guidance for this diagnosis is coming soon.', symptoms: [], recommendations: [],
};

export function pretty(s: string): string {
  const t = s.replace(/[-_]+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

export function contentFor(crop: string, disease: string): DiseaseContent {
  return CONTENT[`${crop.toLowerCase()}-${disease}`] ?? { ...FALLBACK, name: pretty(disease) };
}

const SEVERITY_BADGE: Record<DiseaseContent['severity'], Severity> = {
  High: 'high',
  Moderate: 'moderate',
  Good: 'good',
};

export interface ScanSummary {
  id: string;
  emoji: string;
  crop: string;
  name: string;
  severity: Severity;
  confidence: number;
  createdAt: string;
}

// Compact display fields for a scan list row.
export function summarize(scan: Scan): ScanSummary {
  const d = scan.result.detections[0];
  const content = d ? contentFor(d.crop, d.disease) : FALLBACK;
  return {
    id: scan.id,
    emoji: content.emoji,
    crop: d?.crop ?? 'Crop',
    name: content.name,
    severity: SEVERITY_BADGE[content.severity],
    confidence: Math.round((d?.confidence ?? 0) * 100),
    createdAt: scan.createdAt,
  };
}
