// The single place adapters are wired. Features import services from here, never
// a provider SDK directly. Pass overrides in tests to inject fakes.

import { LocalAnalyticsAdapter } from './analytics/adapters/LocalAnalyticsAdapter';
import type { AnalyticsService } from './analytics/AnalyticsService';
import { SupabaseAuthAdapter } from './auth/adapters/SupabaseAuthAdapter';
import type { AuthService } from './auth/AuthService';
import type { DiagnosisService } from './diagnosis/DiagnosisService';
import { OnDeviceTFLiteAdapter } from './diagnosis/adapters/OnDeviceTFLiteAdapter';
import { LocalFreeTierAdapter } from './entitlement/adapters/LocalFreeTierAdapter';
import type { EntitlementService } from './entitlement/EntitlementService';
import { CloudFeedbackAdapter } from './feedback/adapters/CloudFeedbackAdapter';
import type { FeedbackService } from './feedback/FeedbackService';
import { HybridSolutionAdapter } from './solution/adapters/HybridSolutionAdapter';
import { OfflineKBAdapter } from './solution/adapters/OfflineKBAdapter';
import { OnlineLLMAdapter } from './solution/adapters/OnlineLLMAdapter';
import type { SolutionService } from './solution/SolutionService';
import { SupabaseSyncAdapter } from './sync/adapters/SupabaseSyncAdapter';
import type { SyncService } from './sync/SyncService';
import { KhayaTranslationAdapter } from './translation/adapters/KhayaTranslationAdapter';
import type { TranslationService } from './translation/TranslationService';
import { ForecastService } from './forecast/ForecastService';
import { OpenMeteoAdapter } from './weather/adapters/OpenMeteoAdapter';
import type { WeatherService } from './weather/WeatherService';

export interface Services {
  diagnosis: DiagnosisService;
  feedback: FeedbackService;
  weather: WeatherService;
  solution: SolutionService;
  analytics: AnalyticsService;
  entitlement: EntitlementService;
  auth: AuthService;
  sync: SyncService;
  translation: TranslationService;
  forecast: ForecastService;
}

let services: Services | null = null;

export function initServices(overrides?: Partial<Services>): Services {
  const weatherService = overrides?.weather ?? new OpenMeteoAdapter();

  services = {
    diagnosis: overrides?.diagnosis ?? new OnDeviceTFLiteAdapter(),
    feedback: overrides?.feedback ?? new CloudFeedbackAdapter(),
    weather: weatherService,
    solution: overrides?.solution ?? new HybridSolutionAdapter(new OnlineLLMAdapter(), new OfflineKBAdapter()),
    analytics: overrides?.analytics ?? new LocalAnalyticsAdapter(),
    entitlement: overrides?.entitlement ?? new LocalFreeTierAdapter(),
    auth: overrides?.auth ?? new SupabaseAuthAdapter(),
    sync: overrides?.sync ?? new SupabaseSyncAdapter(),
    translation: overrides?.translation ?? new KhayaTranslationAdapter({
      apiKey: process.env.EXPO_PUBLIC_KHAYA_API_KEY || '',
    }),
    forecast: overrides?.forecast ?? new ForecastService(weatherService),
  };
  return services;
}

export function getServices(): Services {
  return services ?? initServices();
}
