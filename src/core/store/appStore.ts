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
  // Alert ids the farmer has already looked at, so the bell counts what is new
  // rather than what is outstanding. Replaced wholesale on each read, which
  // also drops ids for alerts that no longer exist.
  seenAlertIds: string[];
  setOnboardingComplete: (v: boolean) => void;
  setLanguage: (l: string) => void;
  setThemeMode: (m: ThemeMode) => void;
  setContributeData: (v: boolean) => void;
  markAlertsSeen: (ids: string[]) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      onboardingComplete: false,
      language: 'en',
      themeMode: 'system',
      contributeData: false,
      seenAlertIds: [],
      setOnboardingComplete: (v) => set({ onboardingComplete: v }),
      setLanguage: (l) => set({ language: l }),
      setThemeMode: (m) => set({ themeMode: m }),
      setContributeData: (v) => set({ contributeData: v }),
      markAlertsSeen: (ids) => set({ seenAlertIds: ids }),
    }),
    { name: 'app-storage', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
