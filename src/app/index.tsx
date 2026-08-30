import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { useAppStore } from '@/core/store/appStore';
import { gradients, radius, spacing } from '@/core/theme/tokens';
import { FloraMascot, Text } from '@/core/ui';
import { getServices } from '@/services/registry';

const MIN_SPLASH_MS = 1600;
const MAX_WARMUP_MS = 6000;

// Once per process, not per mount: remounts and dev reloads shouldn't re-count.
let openTracked = false;

export default function Startup() {
  const router = useRouter();
  const { t: tx } = useTranslation();
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);
  const reduced = useReducedMotion();
  const navigated = useRef(false);

  const enter = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (openTracked) return;
    openTracked = true;
    getServices().analytics.track('app_opened');
  }, []);

  useEffect(() => {
    if (reduced) {
      enter.setValue(1);
    } else {
      Animated.timing(enter, { toValue: 1, duration: 420, useNativeDriver: true }).start();
    }

    // The bar is not decoration: the router model is warming up behind it, so
    // the first scan of the session is instant.
    const sweepLoop = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    if (!reduced) sweepLoop.start();

    const warmup = Promise.race([
      getServices().diagnosis.warmup?.() ?? Promise.resolve(),
      new Promise<void>((resolve) => setTimeout(resolve, MAX_WARMUP_MS)),
    ]).catch(() => {});
    const minDelay = new Promise<void>((resolve) => setTimeout(resolve, MIN_SPLASH_MS));

    Promise.all([warmup, minDelay]).then(() => {
      if (navigated.current) return;
      navigated.current = true;
      router.replace(onboardingComplete ? '/home' : '/onboarding');
    });

    return () => sweepLoop.stop();
  }, [enter, onboardingComplete, reduced, router, sweep]);

  const sweepX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-64, 150] });
  const rise = enter.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={gradients.brand}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xxl }}>
        <Animated.View style={{ opacity: enter, transform: [{ translateY: rise }] }}>
          <FloraMascot size={128} expression="excited" animate />
        </Animated.View>

        <Animated.View style={{ alignItems: 'center', gap: spacing.sm, opacity: enter }}>
          <Text variant="display" color="#FFFFFF">
            Crop Care
          </Text>
          <Text variant="body" color="rgba(255,255,255,0.85)">
            {tx('startup.tagline')}
          </Text>
        </Animated.View>

        <Animated.View style={[styles.track, { opacity: enter }]}>
          <Animated.View style={[styles.sweep, { transform: [{ translateX: sweepX }] }]} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: 150, height: 3, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  sweep: { width: 64, height: 3, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.85)' },
});
