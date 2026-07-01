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
  emoji: string;
  name: string;
  scientific: string;
  severity: 'High' | 'Moderate' | 'Good';
  description: string;
  symptoms: string[];
  agronomy?: string;
}

// A leaf's own crop emoji, used for every result (healthy, mapped, or fallback).
const CROP_EMOJI: Record<string, string> = { cashew: '🥜', cassava: '🌿', cocoa: '🍫', maize: '🌽', tomato: '🍅' };

function pretty(s: string): string {
  const t = s.replace(/[-_]+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

export function contentFor(crop: string, disease: string): DiseaseContent {
  // Model labels use underscores (e.g. "leaf_spot"); KB keys use hyphens.
  const cropKey = crop.toLowerCase();
  const diseaseKey = disease.replace(/_/g, '-').toLowerCase();
  const emoji = CROP_EMOJI[cropKey] ?? '🌱';
  if (diseaseKey === 'healthy') {
    return {
      emoji,
      name: 'Healthy',
      scientific: '—',
      severity: 'Good',
      description: 'No disease detected — this leaf looks healthy. Keep up the good practices.',
      symptoms: [],
    };
  }
  const e = KB[`${cropKey}-${diseaseKey}`];
  if (e) {
    return { emoji, name: e.name, scientific: e.scientific, severity: e.severity, description: e.description, symptoms: e.symptoms, agronomy: e.agronomy };
  }
  return {
    emoji,
    name: pretty(disease),
    scientific: '—',
    severity: 'Moderate',
    description: 'Detailed guidance for this diagnosis is coming soon.',
    symptoms: [],
  };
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
  const content = contentFor(d?.crop ?? 'Crop', d?.disease ?? '');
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
