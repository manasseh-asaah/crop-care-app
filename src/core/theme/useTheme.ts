import { useColorScheme, type ViewStyle } from 'react-native';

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

// The one elevated-card surface used across screens (soft shadow in light,
// hairline border in dark). Spread and override per screen as needed.
export function useCard(): ViewStyle {
  const t = useTheme();
  return {
    backgroundColor: t.colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: t.dark ? 1 : 0,
    borderColor: t.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: t.dark ? 0 : 0.05,
    shadowRadius: 8,
    elevation: t.dark ? 0 : 2,
  };
}
