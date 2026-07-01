import type { TextStyle } from 'react-native';

// One brand green family (#16A34A) used across the whole app.
export const palette = {
  green50: '#F0FDF4',
  green100: '#DCFCE7',
  green400: '#4ADE80',
  green500: '#22C55E',
  green600: '#16A34A',
  green700: '#15803D',
  green800: '#166534',
  green900: '#14532D',
  green950: '#052E16',
  gold: '#F4B400',
} as const;

// Brand gradients (dark-on-brand in both light + dark themes).
export const gradients = {
  hero: ['#052E16', '#14532D', '#166534', '#16A34A'] as const,
  header: ['#052E16', '#166534'] as const,
};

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
  heading: { fontFamily: 'Inter_700Bold', fontSize: 19, lineHeight: 26 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export type Severity = 'high' | 'moderate' | 'good';

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  textFaint: string;
  border: string;

  primary: string;
  primaryDark: string;
  onPrimary: string;
  accent: string;

  // status foreground + tinted background (badges, banners)
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
}

export const lightColors: ThemeColors = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  text: '#111827',
  textMuted: '#6B7280',
  textFaint: '#9CA3AF',
  border: '#E5E7EB',

  primary: palette.green600,
  primaryDark: palette.green700,
  onPrimary: '#FFFFFF',
  accent: palette.gold,

  success: palette.green600,
  successBg: palette.green100,
  warning: '#D97706',
  warningBg: '#FEF3C7',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  info: '#2563EB',
  infoBg: '#EFF6FF',
};

export const darkColors: ThemeColors = {
  bg: '#0B0F0D',
  surface: '#15201A',
  surfaceAlt: '#1C2A22',
  text: '#ECF2E9',
  textMuted: '#9DB0A4',
  textFaint: '#6E8378',
  border: '#243029',

  primary: palette.green400,
  primaryDark: palette.green500,
  onPrimary: '#052E16',
  accent: palette.gold,

  success: palette.green400,
  successBg: 'rgba(74,222,128,0.16)',
  warning: '#FBBF24',
  warningBg: 'rgba(251,191,36,0.16)',
  danger: '#F87171',
  dangerBg: 'rgba(248,113,113,0.16)',
  info: '#60A5FA',
  infoBg: 'rgba(96,165,250,0.16)',
};

// Map a severity label to status colours from the active theme.
export function severityColors(sev: Severity, c: ThemeColors): { fg: string; bg: string } {
  switch (sev) {
    case 'high':
      return { fg: c.danger, bg: c.dangerBg };
    case 'moderate':
      return { fg: c.warning, bg: c.warningBg };
    case 'good':
      return { fg: c.success, bg: c.successBg };
  }
}
