// Shared domain types. DiagnosisResult is a list of detections so multi-disease
// and full-plant scans stay additive.

export type DiagnosisStatus = 'ok' | 'uncertain' | 'rejected' | 'error';

export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Detection {
  crop: string;
  disease: string;
  confidence: number; // 0..1, approximate on-device
  bbox?: BBox;
}

export interface DiagnosisResult {
  status: DiagnosisStatus;
  detections: Detection[];
  reason?: string;
  routerConfidence?: number;
}

export interface Scan {
  id: string;
  createdAt: string;
  imageUri: string;
  result: DiagnosisResult;
  feedback?: ScanFeedback;
  context?: EnvironmentContext;
  synced: boolean;
}

export type ScanFeedback = 'correct' | 'incorrect' | 'unsure';

export type WeatherCondition =
  | 'clear'
  | 'partlyCloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'showers'
  | 'thunderstorm'
  | 'unknown';

export interface EnvironmentContext {
  latitude?: number;
  longitude?: number;
  season?: 'dry' | 'rainy' | 'unknown';
  weatherSummary?: string;
  temperatureC?: number;
  feelsLikeC?: number;
  humidity?: number;
  windKph?: number;
  conditionKey?: WeatherCondition;
}

// A spray or other treatment the farmer actually applied. The waiting periods
// come off the product's own label, which is the legal source of truth; the app
// never guesses them. It only counts the days down and warns.
export interface Treatment {
  id: string;
  createdAt: string;
  appliedAt: string;
  crop: string;
  product: string;
  // Days after application before the crop is safe to harvest, per the label.
  preHarvestDays?: number;
  // Hours after application before it is safe to re-enter the field, per the label.
  reEntryHours?: number;
  note?: string;
  scanId?: string; // the diagnosis this was applied for, when there was one
  synced: boolean;
}

export interface TreatmentPlan {
  disease: string;
  crop: string;
  summary: string;
  steps: string[];
  prevention: string[];
  source: 'offline-kb' | 'online-llm';
  locale: string;
}

export interface Session {
  kind: 'guest' | 'authenticated';
  userId?: string;
  email?: string;
}
