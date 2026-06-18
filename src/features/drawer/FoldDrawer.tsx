import { usePathname, useRouter } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, ToastAndroid, useWindowDimensions, View } from 'react-native';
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
const TAB_ROUTES = ['/home', '/scan', '/insights', '/history'];

export function FoldDrawer({ children }: { children: ReactNode }) {
  const { progress, close } = useDrawer();
  const t = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const openX = width * 0.74;
  const start = useSharedValue(0);
  const [isOpen, setIsOpen] = useState(false);
  const lastBack = useRef(0);

  useAnimatedReaction(
    () => progress.value > 0.001,
    (cur, prev) => {
      if (cur !== prev) runOnJS(setIsOpen)(cur);
    },
  );

  // Android back: close drawer → return to Home from a sub-tab → press-again-to-exit on Home.
  useEffect(() => {
    const onBack = () => {
      if (isOpen) {
        close();
        return true;
      }
      if (!TAB_ROUTES.includes(pathname)) return false; // e.g. a modal — let default run
      if (pathname !== '/home') {
        router.navigate('/home');
        return true;
      }
      const now = Date.now();
      if (now - lastBack.current < 2000) return false; // exit the app
      lastBack.current = now;
      if (Platform.OS === 'android') ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [isOpen, pathname, close, router]);

  const pan = Gesture.Pan()
    .enabled(pathname !== '/scan') // don't fold the full-screen camera (its native preview goes black under a transform)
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

  const pageStyle = useAnimatedStyle(() => {
    // Fully closed: no transform/clip, so a nested native camera surface renders.
    if (progress.value === 0) {
      return { transform: [], borderRadius: 0 };
    }
    return {
      transform: [
        { perspective: 900 },
        { translateX: interpolate(progress.value, [0, 1], [0, openX], Extrapolation.CLAMP) },
        { scale: interpolate(progress.value, [0, 1], [1, 0.86], Extrapolation.CLAMP) },
      ],
      borderRadius: interpolate(progress.value, [0, 1], [0, 28], Extrapolation.CLAMP),
    };
  });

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
        <Animated.View style={[styles.page, { backgroundColor: t.colors.bg, overflow: isOpen ? 'hidden' : 'visible' }, pageStyle]}>
          {children}
          {/* catch-scrim: when open, intercepts taps/swipes to close (and blocks child cards) */}
          <Animated.View
            pointerEvents={isOpen ? 'auto' : 'none'}
            style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, dimStyle]}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { ...StyleSheet.absoluteFillObject },
});
