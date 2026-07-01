import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'system' | 'light' | 'dark';

interface AppState {
  onboardingComplete: boolean;
  language: string;
  themeMode: ThemeMode;
  // Opt-in: share scans (image + prediction + feedback) to improve the model. Off by default.
  contributeData: boolean;
  setOnboardingComplete: (v: boolean) => void;
  setLanguage: (l: string) => void;
  setThemeMode: (m: ThemeMode) => void;
  setContributeData: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      onboardingComplete: false,
      language: 'en',
      themeMode: 'system',
      contributeData: false,
      setOnboardingComplete: (v) => set({ onboardingComplete: v }),
      setLanguage: (l) => set({ language: l }),
      setThemeMode: (m) => set({ themeMode: m }),
      setContributeData: (v) => set({ contributeData: v }),
    }),
    { name: 'app-storage', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
