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
  alert: string;
}

export const RISK_RULES: RiskThreshold[] = [
  // Cocoa risks
  {
    crop: 'cocoa',
    disease: 'black_pod',
    conditions: { humidityMin: 75, humidityMax: 100, season: 'rainy' },
    riskLevel: 'high',
    alert: 'High black pod risk — spray preventively weekly in humid weather',
  },
  {
    crop: 'cocoa',
    disease: 'frosty_pod_rot',
    conditions: { humidityMin: 75, humidityMax: 100, tempMin: 15, tempMax: 25 },
    riskLevel: 'high',
    alert: 'Frosty pod rot risk — maintain good farm sanitation, prune pod canopy',
  },
  {
    crop: 'cocoa',
    disease: 'fungal_diseases',
    conditions: { humidityMin: 80, humidityMax: 100, season: 'rainy' },
    riskLevel: 'medium',
    alert: 'Fungal disease risk — ensure good air circulation, remove infected pods',
  },

  // Maize risks
  {
    crop: 'maize',
    disease: 'northern_leaf_blight',
    conditions: { humidityMin: 65, humidityMax: 100, tempMin: 18, tempMax: 27 },
    riskLevel: 'high',
    alert: 'Northern leaf blight risk — scout leaves, remove infected lower leaves',
  },
  {
    crop: 'maize',
    disease: 'southern_leaf_blight',
    conditions: { humidityMin: 70, humidityMax: 100, tempMin: 20, tempMax: 32 },
    riskLevel: 'high',
    alert: 'Southern leaf blight risk — spray with approved fungicide if 25% leaf coverage affected',
  },
  {
    crop: 'maize',
    disease: 'corn_rust',
    conditions: { humidityMin: 75, humidityMax: 100, tempMin: 16, tempMax: 25, season: 'rainy' },
    riskLevel: 'medium',
    alert: 'Corn rust risk — monitor for rust pustules, consider fungicide spray if severe',
  },

  // Cassava risks
  {
    crop: 'cassava',
    disease: 'brown_leaf_spot',
    conditions: { humidityMin: 70, humidityMax: 100, season: 'rainy' },
    riskLevel: 'medium',
    alert: 'Brown leaf spot risk — prune lower infected leaves, improve air circulation',
  },
  {
    crop: 'cassava',
    disease: 'cassava_bacterial_blight',
    conditions: { humidityMin: 75, humidityMax: 100, tempMin: 22, tempMax: 32 },
    riskLevel: 'high',
    alert: 'Cassava bacterial blight risk — use disease-free cuttings, avoid overhead watering',
  },

  // Tomato risks
  {
    crop: 'tomato',
    disease: 'late_blight',
    conditions: { humidityMin: 75, humidityMax: 100, tempMin: 15, tempMax: 25, season: 'rainy' },
    riskLevel: 'high',
    alert: 'Late blight risk — spray with approved fungicide weekly, improve drainage',
  },
  {
    crop: 'tomato',
    disease: 'early_blight',
    conditions: { humidityMin: 70, humidityMax: 100, tempMin: 20, tempMax: 30 },
    riskLevel: 'medium',
    alert: 'Early blight risk — remove infected leaves, mulch to prevent soil splash',
  },
  {
    crop: 'tomato',
    disease: 'powdery_mildew',
    conditions: { humidityMin: 40, humidityMax: 70, tempMin: 18, tempMax: 27 },
    riskLevel: 'medium',
    alert: 'Powdery mildew risk — spray with sulfur, ensure good air circulation',
  },

  // Cashew risks
  {
    crop: 'cashew',
    disease: 'anthracnose',
    conditions: { humidityMin: 75, humidityMax: 100, season: 'rainy' },
    riskLevel: 'high',
    alert: 'Anthracnose risk — prune infected branches, spray if infection on fruits',
  },
  {
    crop: 'cashew',
    disease: 'leaf_spot',
    conditions: { humidityMin: 70, humidityMax: 100, season: 'rainy' },
    riskLevel: 'medium',
    alert: 'Leaf spot risk — improve drainage, remove infected leaves, ensure airflow',
  },
];
