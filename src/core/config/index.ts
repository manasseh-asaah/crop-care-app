// App config. Only public env vars here; anything sensitive stays server-side.

export const config = {
  defaultLocale: 'en',
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  modelBundleDir: 'models',
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? '',
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? '',
  // Fallback location when device location is unavailable (Kumasi / KNUST).
  defaultLocation: { latitude: 6.6885, longitude: -1.6244 },
} as const;

export type AppConfig = typeof config;
