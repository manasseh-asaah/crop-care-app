import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface AppState {
  onboardingComplete: boolean;
  language: string;
  setOnboardingComplete: (v: boolean) => void;
  setLanguage: (l: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      onboardingComplete: false,
      language: 'en',
      setOnboardingComplete: (v) => set({ onboardingComplete: v }),
      setLanguage: (l) => set({ language: l }),
    }),
    { name: 'app-storage', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
