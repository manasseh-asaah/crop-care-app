import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, View, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type Size = 'md' | 'lg';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  disabled,
  loading,
  fullWidth = true,
  accessibilityLabel,
}: Props) {
  const t = useTheme();
  const c = t.colors;

  const bg =
    variant === 'primary' ? c.primary
    : variant === 'secondary' ? c.surfaceAlt
    : variant === 'destructive' ? c.dangerBg
    : 'transparent';
  const fg =
    variant === 'primary' ? c.onPrimary
    : variant === 'destructive' ? c.dangerFg
    : c.text;

  const style: ViewStyle = {
    backgroundColor: bg,
    height: size === 'lg' ? t.hit.primary : t.hit.action,
    paddingHorizontal: t.spacing.xl,
    borderRadius: t.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: t.spacing.sm,
    alignSelf: fullWidth ? 'stretch' : 'flex-start',
    borderWidth: variant === 'ghost' ? 1 : 0,
    borderColor: c.border,
    opacity: disabled ? 0.45 : 1,
  };

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic={variant === 'primary' ? 'medium' : 'light'}
      accessibilityLabel={accessibilityLabel ?? title}
      style={style}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
          {Icon && <Icon size={18} color={fg} />}
          <Text variant="label" color={fg} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}
