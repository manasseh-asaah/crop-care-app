import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'system' | 'light' | 'dark';

interface AppState {
  onboardingComplete: boolean;
  language: string;
  themeMode: ThemeMode;
  setOnboardingComplete: (v: boolean) => void;
  setLanguage: (l: string) => void;
  setThemeMode: (m: ThemeMode) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      onboardingComplete: false,
      language: 'en',
      themeMode: 'system',
      setOnboardingComplete: (v) => set({ onboardingComplete: v }),
      setLanguage: (l) => set({ language: l }),
      setThemeMode: (m) => set({ themeMode: m }),
    }),
    { name: 'app-storage', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
