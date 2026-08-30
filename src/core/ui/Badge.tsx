// A count, not a decoration. It never animates: a badge that pulses forever is
// motion the eye cannot ignore and cannot act on.

import { View } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { Text } from './Text';

export function Badge({ count, max = 9 }: { count: number; max?: number }) {
  const t = useTheme();
  if (count <= 0) return null;
  const label = count > max ? `${max}+` : String(count);

  return (
    <View
      style={{
        position: 'absolute',
        top: -2,
        right: -4,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 5,
        borderRadius: t.radius.pill,
        backgroundColor: t.colors.danger,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: t.colors.bg,
      }}
    >
      <Text variant="caption" color="#FFFFFF" tabular>
        {label}
      </Text>
    </View>
  );
}
