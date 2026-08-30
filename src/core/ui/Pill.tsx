// Status in a form as well as a colour: severity and state read at a glance
// without relying on hue alone.

import { View } from 'react-native';

import { severityColors, type Severity } from '../theme/tokens';
import { useTheme } from '../theme/useTheme';
import { Text } from './Text';

type Tone = Severity | 'neutral' | 'info';

export function Pill({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const t = useTheme();
  const c = t.colors;
  const { fg, bg } =
    tone === 'neutral' ? { fg: c.textMuted, bg: c.surfaceAlt }
    : tone === 'info' ? { fg: c.infoFg, bg: c.infoBg }
    : severityColors(tone, c);

  return (
    <View
      style={{
        backgroundColor: bg,
        paddingHorizontal: t.spacing.sm,
        paddingVertical: t.spacing.xs,
        borderRadius: t.radius.pill,
      }}
    >
      <Text variant="caption" color={fg} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
