// Grouped list: one surface, hairline separators between rows, no border round
// the outside. Content that is a list of things reads as a list, not as a
// stack of individually boxed cards.

import { Children, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/useTheme';

interface Props {
  children: ReactNode;
  /** Sits directly on the page ground instead of its own surface. */
  transparent?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function ListGroup({ children, transparent, style }: Props) {
  const t = useTheme();
  const rows = Children.toArray(children).filter(Boolean);

  return (
    <View
      style={[
        {
          backgroundColor: transparent ? 'transparent' : t.colors.surface,
          borderRadius: t.radius.card,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {rows.map((row, i) => (
        <View key={i}>
          {i > 0 && (
            <View style={{ height: 1, backgroundColor: t.colors.border, marginLeft: t.spacing.lg }} />
          )}
          {row}
        </View>
      ))}
    </View>
  );
}
