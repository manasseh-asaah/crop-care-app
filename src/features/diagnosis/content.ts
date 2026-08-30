// Disease display facts, derived from the agronomic knowledge base
// (src/services/diagnosis/knowledge.json), keyed by `<crop>-<disease>` to match
// the model's labels.

import type { Severity } from '@/core/theme/tokens';
import type { Scan } from '@/core/types';
import knowledge from '@/services/diagnosis/knowledge.json';

interface KbEntry {
  name: string;
  scientific: string;
  severity: 'High' | 'Moderate';
  description: string;
  symptoms: string[];
  summary: string;
  steps: string[];
  prevention: string[];
  agronomy?: string;
}

const KB = knowledge as unknown as Record<string, KbEntry>;

export interface DiseaseContent {
  name: string;
  // i18n key under `kbNames.*`. The English `name` is the fallback, so an
  // untranslated locale still reads correctly.
  nameKey: string;
  scientific: string;
  severity: 'High' | 'Moderate' | 'Good';
  description: string;
  symptoms: string[];
  agronomy?: string;
}

function pretty(s: string): string {
  const t = s.replace(/[-_]+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

export function contentFor(crop: string, disease: string): DiseaseContent {
  // Model labels use underscores (e.g. "leaf_spot"); KB keys use hyphens.
  const cropKey = crop.toLowerCase();
  const diseaseKey = disease.replace(/_/g, '-').toLowerCase();
  if (diseaseKey === 'healthy') {
    return {
      name: 'Healthy',
      nameKey: 'kbNames.healthy',
      scientific: '—',
      severity: 'Good',
      description: 'No disease detected — this leaf looks healthy. Keep up the good practices.',
      symptoms: [],
    };
  }
  const kbKey = `${cropKey}-${diseaseKey}`;
  const e = KB[kbKey];
  if (e) {
    return { name: e.name, nameKey: `kbNames.${kbKey}`, scientific: e.scientific, severity: e.severity, description: e.description, symptoms: e.symptoms, agronomy: e.agronomy };
  }
  return {
    name: pretty(disease),
    nameKey: `kbNames.${kbKey}`,
    scientific: '—',
    severity: 'Moderate',
    description: 'Detailed guidance for this diagnosis is coming soon.',
    symptoms: [],
  };
}

export const SEVERITY_BADGE: Record<DiseaseContent['severity'], Severity> = {
  High: 'high',
  Moderate: 'moderate',
  Good: 'good',
};

export interface ScanSummary {
  id: string;
  crop: string;
  cropKey: string; // i18n key under `crops.*`
  name: string;
  nameKey: string; // i18n key under `kbNames.*`
  severity: Severity;
  confidence: number;
  createdAt: string;
  /**
   * False when the model returned nothing to name — a rejected photo or a
   * failed run. `crop`, `severity` and `confidence` say nothing in that case
   * and must not be rendered: a failed scan is not a moderate diagnosis.
   */
  identified: boolean;
}

// Compact display fields for a scan list row.
export function summarize(scan: Scan): ScanSummary {
  const d = scan.result.detections[0];
  if (!d) {
    // A rejected or errored scan is still a row in the farmer's history, and it
    // has to say what it is. Left to the KB lookup it came back with an empty
    // name and a "Moderate" badge, which read as a diagnosis that had simply
    // lost its title.
    return {
      id: scan.id,
      crop: '',
      cropKey: '',
      name: 'Not recognized',
      nameKey: 'disease.rejectedTitle',
      severity: 'moderate',
      confidence: 0,
      createdAt: scan.createdAt,
      identified: false,
    };
  }
  const crop = d.crop;
  const content = contentFor(crop, d.disease);
  return {
    id: scan.id,
    crop,
    cropKey: `crops.${crop.toLowerCase()}`,
    name: content.name,
    nameKey: content.nameKey,
    severity: SEVERITY_BADGE[content.severity],
    confidence: Math.round((d.confidence ?? 0) * 100),
    createdAt: scan.createdAt,
    identified: true,
  };
}
