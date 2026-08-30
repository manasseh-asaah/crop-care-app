// A panel that slides in over the page and can be pushed back off it.
//
// This is deliberately not the fold drawer this app used to have: the page
// behind does not scale, rotate or round off. It sits still under a scrim while
// a flat panel covers most of it. Somewhere you dip into and leave should be
// leavable with a swipe, rather than a tap on the top-left corner — the
// furthest thing from a thumb on a phone held in one hand.

import type { ReactNode } from 'react';
import { useCallback, useEffect } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../theme/useTheme';

const WIDTH_FRACTION = 0.78;
const OPEN_MS = 220;
const CLOSE_MS = 180;
// Past this much of the panel, or fast enough, the swipe means "go away".
const DISMISS_FRACTION = 0.35;
const DISMISS_VELOCITY = 600;

interface Props {
  /**
   * Receives the panel's own close function, so a control inside the panel
   * dismisses it with the same animation as a swipe instead of popping the
   * route out from under it.
   */
  children: (close: () => void) => ReactNode;
  /** Called once the panel has finished animating off screen. */
  onClose: () => void;
  /** Spoken label for the area beside the panel, which closes it when tapped. */
  scrimLabel: string;
}

export function SlideOverPanel({ children, onClose, scrimLabel }: Props) {
  const { width } = useWindowDimensions();
  const t = useTheme();
  const reduced = useReducedMotion();
  const panelW = Math.round(width * WIDTH_FRACTION);

  // 1 = fully open, 0 = fully off to the left.
  const progress = useSharedValue(0);
  const start = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: reduced ? 0 : OPEN_MS });
  }, [progress, reduced]);

  const close = useCallback(() => {
    if (reduced) {
      progress.value = 0;
      onClose();
      return;
    }
    progress.value = withTiming(0, { duration: CLOSE_MS }, (done) => {
      if (done) runOnJS(onClose)();
    });
  }, [onClose, progress, reduced]);

  // Android back closes the panel rather than popping the route out from under
  // the exit animation.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-20, 20])
    .onBegin(() => {
      start.value = progress.value;
    })
    .onUpdate((e) => {
      // Only leftward drag does anything; pulling right past open is ignored.
      progress.value = Math.min(1, Math.max(0, start.value + e.translationX / panelW));
    })
    .onEnd((e) => {
      const dismissed = e.velocityX < -DISMISS_VELOCITY || progress.value < 1 - DISMISS_FRACTION;
      if (dismissed) {
        progress.value = withTiming(0, { duration: CLOSE_MS }, (done) => {
          if (done) runOnJS(onClose)();
        });
      } else {
        progress.value = withTiming(1, { duration: CLOSE_MS });
      }
    });

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, 1], [-panelW, 0], Extrapolation.CLAMP) }],
  }));

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 0.45], Extrapolation.CLAMP),
  }));

  const tapScrim = Gesture.Tap().onEnd(() => {
    runOnJS(close)();
  });

  return (
    <View style={StyleSheet.absoluteFill}>
      <GestureDetector gesture={tapScrim}>
        <Animated.View
          accessible
          accessibilityRole="button"
          accessibilityLabel={scrimLabel}
          style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, scrimStyle]}
        />
      </GestureDetector>

      <GestureDetector gesture={pan}>
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: panelW,
              backgroundColor: t.colors.bg,
              ...t.elevation,
            },
            panelStyle,
          ]}
        >
          {children(close)}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
