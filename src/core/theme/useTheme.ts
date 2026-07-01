import { useColorScheme } from 'react-native';

import { useAppStore } from '../store/appStore';
import { darkColors, lightColors, radius, spacing, typography, type ThemeColors } from './tokens';

export interface Theme {
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  dark: boolean;
}

export function useTheme(): Theme {
  const system = useColorScheme();
  const mode = useAppStore((s) => s.themeMode);
  const dark = mode === 'system' ? system === 'dark' : mode === 'dark';
  return { colors: dark ? darkColors : lightColors, spacing, radius, typography, dark };
}
