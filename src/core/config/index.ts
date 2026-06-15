// App config. Only public env vars here; anything sensitive stays server-side.

export const config = {
  defaultLocale: 'en',
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  modelBundleDir: 'models',
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? '',
} as const;

export type AppConfig = typeof config;
