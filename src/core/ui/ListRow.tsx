import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface Props {
  label: string;
  /** Secondary line under the label. */
  subtitle?: string;
  icon?: LucideIcon;
  /** Leading slot that replaces the icon (a thumbnail, a crop glyph). */
  leading?: ReactNode;
  /** Right-aligned value text, before the trailing slot. */
  value?: string;
  /** Right-most slot (a pill, a switch, a count). */
  trailing?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  accessibilityLabel?: string;
}

export function ListRow({
  label,
  subtitle,
  icon: Icon,
  leading,
  value,
  trailing,
  onPress,
  chevron,
  destructive,
  accessibilityLabel,
}: Props) {
  const t = useTheme();
  const c = t.colors;
  const showChevron = chevron ?? Boolean(onPress);

  const body = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing.md,
        minHeight: 52,
        paddingHorizontal: t.spacing.lg,
        paddingVertical: t.spacing.md,
      }}
    >
      {leading}
      {!leading && Icon && <Icon size={20} color={destructive ? c.dangerFg : c.textMuted} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label" color={destructive ? c.dangerFg : undefined} numberOfLines={2}>
          {label}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="muted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {trailing}
      {showChevron && <ChevronRight size={18} color={c.textFaint} />}
    </View>
  );

  if (!onPress) return body;
  return (
    <PressableScale onPress={onPress} scaleTo={0.99} accessibilityLabel={accessibilityLabel ?? label}>
      {body}
    </PressableScale>
  );
}
