// Two or three mutually exclusive choices, shown at once. More than three and
// it becomes a row of unreadable slivers in Twi, so use a Sheet instead.

import { View } from 'react-native';

import { useTheme } from '../theme/useTheme';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

interface Props<T extends string | number> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function Segmented<T extends string | number>({ options, value, onChange }: Props<T>) {
  const t = useTheme();
  const c = t.colors;

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: c.surfaceAlt,
        borderRadius: t.radius.control,
        padding: t.spacing.xs,
        gap: t.spacing.xs,
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <PressableScale
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            scaleTo={0.98}
            accessibilityLabel={o.label}
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              minHeight: 40,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: t.radius.control - 4,
              backgroundColor: active ? c.primary : 'transparent',
            }}
          >
            <Text variant="caption" tone={active ? 'onPrimary' : 'muted'} numberOfLines={1}>
              {o.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
