// A card is a surface, not a box: it is separated from the page ground by its
// own colour, never by a border or a shadow. `tone` tints it when the card
// itself is the status (a risk banner, a harvest-safety warning).

import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { PressableScale } from './PressableScale';

export type CardTone = 'surface' | 'alt' | 'success' | 'warning' | 'danger' | 'info';

interface Props {
  children: ReactNode;
  tone?: CardTone;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Card({ children, tone = 'surface', onPress, style, accessibilityLabel }: Props) {
  const t = useTheme();
  const c = t.colors;
  const bg =
    tone === 'alt' ? c.surfaceAlt
    : tone === 'success' ? c.successBg
    : tone === 'warning' ? c.warningBg
    : tone === 'danger' ? c.dangerBg
    : tone === 'info' ? c.infoBg
    : c.surface;

  const base: ViewStyle = {
    backgroundColor: bg,
    borderRadius: t.radius.card,
    padding: t.spacing.lg,
  };

  if (onPress) {
    return (
      <PressableScale onPress={onPress} scaleTo={0.985} accessibilityLabel={accessibilityLabel} style={[base, style]}>
        {children}
      </PressableScale>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}
