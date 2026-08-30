import type { TextStyle, ViewStyle } from 'react-native';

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
} as const;

// The single brand gradient, and the only gradient in the app. It is reserved
// for the startup screen, where the whole screen is the brand for a moment.
// Everything after it — onboarding included — is flat.
export const gradients = {
  brand: ['#052E16', '#14532D', '#166534', '#16A34A'] as const,
};

// 4-point grid. `gutter` is the screen edge inset every screen shares.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  gutter: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

// Controls, cards, sheets, pills. Nothing else.
export const radius = {
  control: 12,
  card: 16,
  sheet: 24,
  pill: 999,
} as const;

// Six steps. 12px is the floor: this is read outdoors at arm's length.
export const typography = {
  display: { fontFamily: 'Inter_700Bold', fontSize: 32, lineHeight: 38, letterSpacing: -0.5 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  heading: { fontFamily: 'Inter_600SemiBold', fontSize: 18, lineHeight: 24 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

// Minimum touch target, and the taller one primary actions get.
export const hit = { min: 44, action: 48, primary: 56 } as const;

// The one shadow in the app: the raised scan button, sheets, and modals.
export const elevation: ViewStyle = {
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.14,
  shadowRadius: 12,
  elevation: 6,
};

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

  // status accent (icons, fills) + tinted background (badges, banners)
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;

  // Text sitting on the matching tint. The accent colours above are tuned for
  // icons and fills, where 3:1 is enough; text needs 4.5:1 and the app is read
  // outdoors in full sun, so small type gets its own darker foreground.
  successFg: string;
  warningFg: string;
  dangerFg: string;
  infoFg: string;
  // Brand green at a weight that is legible as small text on a light surface.
  primaryText: string;
}

// Neutrals carry a slight green cast rather than the usual blue-grey slate:
// beside the brand green a cool grey reads as a different app's chrome.
export const lightColors: ThemeColors = {
  bg: '#F5F7F3',
  surface: '#FFFFFF',
  surfaceAlt: '#F0F3ED',
  text: '#171B16',
  // Both tiers clear 4.5:1 on surface and on bg. A faint grey that only
  // clears 2.5:1 is unreadable on a cheap screen in daylight.
  textMuted: '#4A5450',
  textFaint: '#616B65',
  border: '#E0E5DB',

  // green600 left white button text at 3.3:1. Primary carries the app's main
  // actions, so it steps down one shade to clear AA.
  primary: palette.green700,
  primaryDark: palette.green800,
  onPrimary: '#FFFFFF',

  success: palette.green600,
  successBg: palette.green100,
  warning: '#D97706',
  warningBg: '#FEF3C7',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  info: '#2563EB',
  infoBg: '#EFF6FF',

  successFg: palette.green800,
  warningFg: '#92400E',
  dangerFg: '#991B1B',
  infoFg: '#1E40AF',
  // A shade darker than `primary`: small green text has to clear 4.5:1 on the
  // tinted surfaceAlt that chips and segmented tracks use, and green700 there
  // lands at 4.48:1.
  primaryText: palette.green800,
};

export const darkColors: ThemeColors = {
  bg: '#0F120F',
  surface: '#171C16',
  surfaceAlt: '#212820',
  text: '#E9EDE7',
  textMuted: '#9EA89A',
  textFaint: '#8B9587',
  border: '#272E25',

  primary: palette.green400,
  primaryDark: palette.green500,
  onPrimary: '#052E16',

  success: palette.green400,
  successBg: 'rgba(74,222,128,0.16)',
  warning: '#FBBF24',
  warningBg: 'rgba(251,191,36,0.16)',
  danger: '#F87171',
  dangerBg: 'rgba(248,113,113,0.16)',
  info: '#60A5FA',
  infoBg: 'rgba(96,165,250,0.16)',

  // On dark, the accents already clear 4.5:1 against their own tint, so the
  // text foregrounds match them rather than diverging for no reason.
  successFg: palette.green400,
  warningFg: '#FBBF24',
  dangerFg: '#F87171',
  infoFg: '#60A5FA',
  primaryText: palette.green400,
};

// Map a severity label to status colours from the active theme. `fg` is the
// text foreground, so it uses the darker on-tint tokens; `accent` is for an
// icon or fill beside it, where the lighter accent still reads.
export function severityColors(
  sev: Severity,
  c: ThemeColors,
): { fg: string; bg: string; accent: string } {
  switch (sev) {
    case 'high':
      return { fg: c.dangerFg, bg: c.dangerBg, accent: c.danger };
    case 'moderate':
      return { fg: c.warningFg, bg: c.warningBg, accent: c.warning };
    case 'good':
      return { fg: c.successFg, bg: c.successBg, accent: c.success };
  }
}
