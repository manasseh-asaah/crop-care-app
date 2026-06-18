import { type ReactNode, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/core/theme/useTheme';

import { DrawerContent } from './DrawerContent';
import { DRAWER_SPRING, useDrawer } from './DrawerContext';

const EDGE = 28;

export function FoldDrawer({ children }: { children: ReactNode }) {
  const { progress } = useDrawer();
  const t = useTheme();
  const { width } = useWindowDimensions();
  const openX = width * 0.74;
  const start = useSharedValue(0);
  const [isOpen, setIsOpen] = useState(false);

  // "not fully closed" — used only to widen the gesture's catch area + enable tap.
  useAnimatedReaction(
    () => progress.value > 0.001,
    (cur, prev) => {
      if (cur !== prev) runOnJS(setIsOpen)(cur);
    },
  );

  // One continuous pan handles BOTH open and close, so a single uninterrupted
  // drag can fold and unfold freely. hitSlop limits where a NEW drag may start
  // (left edge when closed; anywhere when open) without ever disabling the
  // in-flight gesture.
  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-16, 16])
    .hitSlop(isOpen ? { left: 0, right: 0 } : { right: -(width - EDGE) })
    .onBegin(() => {
      start.value = progress.value;
    })
    .onUpdate((e) => {
      progress.value = Math.min(1, Math.max(0, start.value + e.translationX / openX));
    })
    .onEnd((e) => {
      const open = e.velocityX > 400 ? true : e.velocityX < -400 ? false : progress.value > 0.5;
      progress.value = withSpring(open ? 1 : 0, DRAWER_SPRING);
    });

  const tap = Gesture.Tap()
    .enabled(isOpen)
    .onEnd(() => {
      progress.value = withSpring(0, DRAWER_SPRING);
    });

  const pageStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { translateX: interpolate(progress.value, [0, 1], [0, openX], Extrapolation.CLAMP) },
      { scale: interpolate(progress.value, [0, 1], [1, 0.86], Extrapolation.CLAMP) },
    ],
    borderRadius: interpolate(progress.value, [0, 1], [0, 28], Extrapolation.CLAMP),
  }));

  const dimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 0.28], Extrapolation.CLAMP),
  }));

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {/* drawer panel (behind the page) */}
      <View style={StyleSheet.absoluteFill}>
        <DrawerContent />
      </View>

      {/* main page that folds aside */}
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <Animated.View style={[styles.page, { backgroundColor: t.colors.bg }, pageStyle]}>
          {children}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, dimStyle]} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
});
