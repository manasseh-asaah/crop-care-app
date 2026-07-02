// Staggered entrance for cards/rows: fade + rise on mount, instant when the OS
// asks for reduced motion.

import { type ReactNode, useEffect, useRef } from 'react';
import { Animated } from 'react-native';

import { useReducedMotion } from '../hooks/useReducedMotion';

export function Stagger({ delay = 0, children }: { delay?: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const o = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (reduced) {
      o.setValue(1);
      y.setValue(0);
      return;
    }
    const tm = setTimeout(() => {
      Animated.parallel([
        Animated.timing(o, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(y, { toValue: 0, friction: 8, tension: 60, useNativeDriver: true }),
      ]).start();
    }, delay);
    return () => clearTimeout(tm);
  }, [delay, o, y, reduced]);

  return <Animated.View style={{ opacity: o, transform: [{ translateY: y }] }}>{children}</Animated.View>;
}
