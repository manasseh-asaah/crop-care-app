// Weather thresholds that put a crop at risk for a given disease. The advice
// copy lives in i18n under `alerts.rules.<crop>_<disease>` so it renders in the
// farmer's language; nothing here is user-facing text.

export interface RiskThreshold {
  crop: string;
  disease: string;
  conditions: {
    humidityMin?: number;
    humidityMax?: number;
    tempMin?: number;
    tempMax?: number;
    season?: string; // 'rainy' | 'dry'
  };
  riskLevel: 'low' | 'medium' | 'high';
}

export const RISK_RULES: RiskThreshold[] = [
  // Cocoa
  {
    crop: 'cocoa',
    disease: 'black_pod',
    conditions: { humidityMin: 75, humidityMax: 100, season: 'rainy' },
    riskLevel: 'high',
  },
  {
    crop: 'cocoa',
    disease: 'frosty_pod_rot',
    conditions: { humidityMin: 75, humidityMax: 100, tempMin: 15, tempMax: 25 },
    riskLevel: 'high',
  },
  {
    crop: 'cocoa',
    disease: 'fungal_diseases',
    conditions: { humidityMin: 80, humidityMax: 100, season: 'rainy' },
    riskLevel: 'medium',
  },

  // Maize
  {
    crop: 'maize',
    disease: 'northern_leaf_blight',
    conditions: { humidityMin: 65, humidityMax: 100, tempMin: 18, tempMax: 27 },
    riskLevel: 'high',
  },
  {
    crop: 'maize',
    disease: 'southern_leaf_blight',
    conditions: { humidityMin: 70, humidityMax: 100, tempMin: 20, tempMax: 32 },
    riskLevel: 'high',
  },
  {
    crop: 'maize',
    disease: 'corn_rust',
    conditions: { humidityMin: 75, humidityMax: 100, tempMin: 16, tempMax: 25, season: 'rainy' },
    riskLevel: 'medium',
  },

  // Cassava
  {
    crop: 'cassava',
    disease: 'brown_leaf_spot',
    conditions: { humidityMin: 70, humidityMax: 100, season: 'rainy' },
    riskLevel: 'medium',
  },
  {
    crop: 'cassava',
    disease: 'cassava_bacterial_blight',
    conditions: { humidityMin: 75, humidityMax: 100, tempMin: 22, tempMax: 32 },
    riskLevel: 'high',
  },

  // Tomato
  {
    crop: 'tomato',
    disease: 'late_blight',
    conditions: { humidityMin: 75, humidityMax: 100, tempMin: 15, tempMax: 25, season: 'rainy' },
    riskLevel: 'high',
  },
  {
    crop: 'tomato',
    disease: 'early_blight',
    conditions: { humidityMin: 70, humidityMax: 100, tempMin: 20, tempMax: 30 },
    riskLevel: 'medium',
  },
  {
    crop: 'tomato',
    disease: 'powdery_mildew',
    conditions: { humidityMin: 40, humidityMax: 70, tempMin: 18, tempMax: 27 },
    riskLevel: 'medium',
  },

  // Cashew
  {
    crop: 'cashew',
    disease: 'anthracnose',
    conditions: { humidityMin: 75, humidityMax: 100, season: 'rainy' },
    riskLevel: 'high',
  },
  {
    crop: 'cashew',
    disease: 'leaf_spot',
    conditions: { humidityMin: 70, humidityMax: 100, season: 'rainy' },
    riskLevel: 'medium',
  },
];
