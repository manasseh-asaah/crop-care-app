import { useTheme } from '../theme/useTheme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface Props {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}

export function Chip({ label, selected, onPress }: Props) {
  const t = useTheme();
  const c = t.colors;
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      haptic="light"
      accessibilityLabel={label}
      accessibilityState={{ selected: Boolean(selected) }}
      style={{
        paddingHorizontal: t.spacing.lg,
        minHeight: t.hit.min,
        justifyContent: 'center',
        borderRadius: t.radius.pill,
        backgroundColor: selected ? c.primary : c.surface,
        borderWidth: 1,
        borderColor: selected ? c.primary : c.border,
      }}
    >
      <Text variant="caption" tone={selected ? 'onPrimary' : 'muted'} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}
