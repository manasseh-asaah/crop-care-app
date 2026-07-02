import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { useAppStore } from '@/core/store/appStore';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { getServices } from '@/services/registry';

const LEAVES = [0.1, 0.22, 0.38, 0.5, 0.64, 0.78, 0.9];
const MIN_SPLASH_MS = 2400;
const MAX_WARMUP_MS = 6000;

// Once per process, not per mount: remounts and dev reloads shouldn't re-count.
let openTracked = false;

function LeafGlyph({ size = 20, opacity = 1 }: { size?: number; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={opacity}>
      <Path d="M12 3 C18 6.5 19 14 12 21 C5 14 6 6.5 12 3 Z" fill="#4ADE80" />
      <Path d="M12 6 V18" stroke="#DCFCE7" strokeWidth="1" strokeLinecap="round" />
    </Svg>
  );
}

function FloatingLeaf({ x, delay, duration, screenH }: { x: number; delay: number; duration: number; screenH: number }) {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(p, { toValue: 1, duration, delay, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, duration, p]);

  const translateY = p.interpolate({ inputRange: [0, 1], outputRange: [screenH * 0.92, -48] });
  const rotate = p.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '280deg'] });
  const opacity = p.interpolate({ inputRange: [0, 0.12, 0.88, 1], outputRange: [0, 0.75, 0.75, 0] });

  return (
    <Animated.View style={{ position: 'absolute', left: `${x * 100}%`, transform: [{ translateY }, { rotate }], opacity }}>
      <LeafGlyph size={20} />
    </Animated.View>
  );
}

function Ring({ size, v }: { size: number; v: Animated.Value }) {
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.6] });
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });
  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
      <Animated.View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: 'rgba(255,255,255,0.4)',
          transform: [{ scale }],
          opacity,
        }}
      />
    </View>
  );
}

export default function Startup() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { t: tx } = useTranslation();
  const onboardingComplete = useAppStore((s) => s.onboardingComplete);
  const reduced = useReducedMotion();
  const navigated = useRef(false);

  const mascotScale = useRef(new Animated.Value(0)).current;
  const mascotOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(40)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const subOpacity = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (openTracked) return;
    openTracked = true;
    getServices().analytics.track('app_opened');
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(mascotScale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
      Animated.timing(mascotOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();

    Animated.sequence([
      Animated.delay(300),
      Animated.parallel([
        Animated.timing(titleY, { toValue: 0, duration: 520, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 520, useNativeDriver: true }),
      ]),
      Animated.timing(subOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();

    const ringLoop = (v: Animated.Value, delay: number) =>
      Animated.loop(Animated.timing(v, { toValue: 1, duration: 2200, delay, easing: Easing.out(Easing.ease), useNativeDriver: true }));
    const l1 = ringLoop(ring1, 0);
    const l2 = ringLoop(ring2, 750);
    const sweepLoop = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    if (!reduced) {
      l1.start();
      l2.start();
      sweepLoop.start();
    }

    // The splash does real work: warm up the router model so the first scan is
    // instant. Leave once both the warm-up (capped) and the intro have played.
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

    return () => {
      l1.stop();
      l2.stop();
      sweepLoop.stop();
    };
  }, [mascotOpacity, mascotScale, onboardingComplete, reduced, ring1, ring2, router, subOpacity, sweep, titleOpacity, titleY]);

  const sweepX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-64, 150] });

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#052E16', '#14532D', '#166534', '#16A34A']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {!reduced && LEAVES.map((x, i) => (
        <FloatingLeaf key={i} x={x} delay={i * 500} duration={3600 + i * 130} screenH={height} />
      ))}

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 30 }}>
        <View style={{ width: 210, height: 210, alignItems: 'center', justifyContent: 'center' }}>
          <Ring size={200} v={ring2} />
          <Ring size={160} v={ring1} />
          <Animated.View style={{ opacity: mascotOpacity, transform: [{ scale: mascotScale }] }}>
            <FloraMascot size={130} expression="excited" />
          </Animated.View>
        </View>

        <View style={{ alignItems: 'center', gap: 8 }}>
          <Animated.Text style={[styles.title, { opacity: titleOpacity, transform: [{ translateY: titleY }] }]}>
            Crop Care
          </Animated.Text>
          <Animated.Text style={[styles.sub, { opacity: subOpacity }]}>{tx('startup.tagline')}</Animated.Text>
        </View>

        <Animated.View style={[styles.track, { opacity: subOpacity }]}>
          <Animated.View style={[styles.sweep, { transform: [{ translateX: sweepX }] }]} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 40, letterSpacing: -0.5 },
  sub: { color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_500Medium', fontSize: 16 },
  track: { width: 150, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  sweep: { width: 64, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.85)' },
});
