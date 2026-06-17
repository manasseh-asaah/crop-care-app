import type { TextStyle } from 'react-native';

export const palette = {
  leaf: '#1B5E20',
  crop: '#2E7D32',
  sprout: '#66BB6A',
  gold: '#F4B400',
  goldDeep: '#C98A00',
  soil: '#5D4037',
  mist: '#F1F8E9',
  ink: '#1A1C19',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 28,
  pill: 999,
} as const;

export const typography = {
  display: { fontFamily: 'Inter_700Bold', fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  heading: { fontFamily: 'Inter_600SemiBold', fontSize: 19, lineHeight: 26 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primaryText: string;
  accent: string;
  accentText: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  warning: string;
  danger: string;
}

export const lightColors: ThemeColors = {
  bg: '#FBFDF8',
  surface: '#FFFFFF',
  surfaceAlt: palette.mist,
  primary: palette.leaf,
  primaryText: '#FFFFFF',
  accent: palette.gold,
  accentText: '#3A2E00',
  text: palette.ink,
  textMuted: '#5A6157',
  border: '#E4EADE',
  success: palette.crop,
  warning: palette.goldDeep,
  danger: '#C62828',
};

export const darkColors: ThemeColors = {
  bg: '#0F1511',
  surface: '#172019',
  surfaceAlt: '#1E2A22',
  primary: palette.sprout,
  primaryText: '#0B130D',
  accent: palette.gold,
  accentText: '#3A2E00',
  text: '#ECF2E9',
  textMuted: '#9DA89A',
  border: '#2A352C',
  success: palette.sprout,
  warning: palette.gold,
  danger: '#EF5350',
};
