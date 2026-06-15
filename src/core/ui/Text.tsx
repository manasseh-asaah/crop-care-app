import { Text as RNText, type TextProps } from 'react-native';

import { typography } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';

type Variant = keyof typeof typography;

interface Props extends TextProps {
  variant?: Variant;
  color?: string;
  muted?: boolean;
  center?: boolean;
}

export function Text({ variant = 'body', color, muted, center, style, ...rest }: Props) {
  const t = useTheme();
  return (
    <RNText
      {...rest}
      style={[
        typography[variant],
        { color: color ?? (muted ? t.colors.textMuted : t.colors.text) },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}
