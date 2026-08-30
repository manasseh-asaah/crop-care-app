// Placeholder block while real content loads. Reduced motion gets a static
// block rather than a pulse.

import { useEffect, useRef } from 'react';
import { Animated, type DimensionValue } from 'react-native';

import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../theme/useTheme';

interface Props {
  height: number;
  width?: DimensionValue;
  radius?: number;
}

export function Skeleton({ height, width = '100%', radius }: Props) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const o = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (reduced) {
      o.setValue(0.6);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(o, { toValue: 0.6, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [o, reduced]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height,
        width,
        borderRadius: radius ?? t.radius.control,
        backgroundColor: t.colors.surfaceAlt,
        opacity: o,
      }}
    />
  );
}
