import { ActivityIndicator, Pressable } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({ title, onPress, variant = 'primary', disabled, loading, fullWidth }: Props) {
  const t = useTheme();
  const bg =
    variant === 'primary' ? t.colors.primary : variant === 'secondary' ? t.colors.surfaceAlt : 'transparent';
  const fg = variant === 'primary' ? t.colors.primaryText : t.colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => ({
        backgroundColor: bg,
        opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderRadius: t.radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: t.spacing.sm,
        alignSelf: fullWidth ? 'stretch' : 'flex-start',
        borderWidth: variant === 'ghost' ? 1.5 : 0,
        borderColor: t.colors.border,
      })}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text variant="label" color={fg}>{title}</Text>}
    </Pressable>
  );
}
