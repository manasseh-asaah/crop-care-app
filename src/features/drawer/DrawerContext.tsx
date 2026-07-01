import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { type SharedValue, useSharedValue, withSpring } from 'react-native-reanimated';

export const DRAWER_SPRING = { damping: 18, stiffness: 170, mass: 0.6 };

interface DrawerApi {
  progress: SharedValue<number>; // 0 = closed, 1 = open
  open: () => void;
  close: () => void;
  toggle: () => void;
}

const DrawerCtx = createContext<DrawerApi | null>(null);

export function DrawerProvider({ children }: { children: ReactNode }) {
  const progress = useSharedValue(0);

  const api = useMemo<DrawerApi>(
    () => ({
      progress,
      open: () => {
        progress.value = withSpring(1, DRAWER_SPRING);
      },
      close: () => {
        progress.value = withSpring(0, DRAWER_SPRING);
      },
      toggle: () => {
        progress.value = withSpring(progress.value > 0.5 ? 0 : 1, DRAWER_SPRING);
      },
    }),
    [progress],
  );

  return <DrawerCtx.Provider value={api}>{children}</DrawerCtx.Provider>;
}

export function useDrawer(): DrawerApi {
  const ctx = useContext(DrawerCtx);
  if (!ctx) throw new Error('useDrawer must be used inside DrawerProvider');
  return ctx;
}
