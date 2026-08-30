// The app's only text component. Size and weight come from the ramp in
// tokens.ts and nowhere else: `fontSize` and `fontFamily` literals are a lint
// error outside core/, so a screen cannot invent a seventh type step.

import { Text as RNText, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type Variant = keyof typeof typography;
type Tone = 'default' | 'muted' | 'faint' | 'primary' | 'onPrimary';

interface Props extends Omit<TextProps, 'style'> {
  variant?: Variant;
  tone?: Tone;
  /** Explicit colour, for text on a semantic tint. Wins over `tone`. */
  color?: string;
  center?: boolean;
  italic?: boolean;
  /** Line up digits in columns (counts, percentages, countdowns). */
  tabular?: boolean;
  /** Layout only — spacing and flex. Type comes from `variant`. */
  style?: StyleProp<TextStyle>;
}

export function Text({
  variant = 'body',
  tone = 'default',
  color,
  center,
  italic,
  tabular,
  style,
  ...rest
}: Props) {
  const c = useTheme().colors;
  const toneColor =
    tone === 'muted' ? c.textMuted
    : tone === 'faint' ? c.textFaint
    : tone === 'primary' ? c.primaryText
    : tone === 'onPrimary' ? c.onPrimary
    : c.text;

  return (
    <RNText
      {...rest}
      style={[
        typography[variant],
        { color: color ?? toneColor },
        center && { textAlign: 'center' },
        italic && { fontStyle: 'italic' },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}
