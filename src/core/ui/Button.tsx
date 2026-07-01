import { ActivityIndicator, View } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { PressableScale } from './PressableScale';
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
  const fg = variant === 'primary' ? t.colors.onPrimary : t.colors.text;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic={variant === 'primary' ? 'medium' : 'light'}
      style={{
        backgroundColor: bg,
        opacity: disabled ? 0.5 : 1,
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
      }}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
          <Text variant="label" color={fg}>
            {title}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}
