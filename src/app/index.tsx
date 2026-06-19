import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { useAppStore } from '@/core/store/appStore';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { getServices } from '@/services/registry';

const LEAVES = [0.1, 0.22, 0.38, 0.5, 0.64, 0.78, 0.9];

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
  const opacity = p.interpolate({ inputRange: [0, 0.12, 0.88, 1], outputRange: [0, 0.8, 0.8, 0] });

  return (
    <Animated.Text style={{ position: 'absolute', left: `${x * 100}%`, fontSize: 22, transform: [{ translateY }, { rotate }], opacity }}>
      🍃
    </Animated.Text>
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
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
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
      Animated.timing(badgeOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();

    const ringLoop = (v: Animated.Value, delay: number) =>
      Animated.loop(Animated.timing(v, { toValue: 1, duration: 2200, delay, easing: Easing.out(Easing.ease), useNativeDriver: true }));
    const l1 = ringLoop(ring1, 0);
    const l2 = ringLoop(ring2, 750);
    if (!reduced) {
      l1.start();
      l2.start();
    }

    const t = setTimeout(() => {
      if (navigated.current) return;
      navigated.current = true;
      router.replace(onboardingComplete ? '/home' : '/onboarding');
    }, 2900);

    return () => {
      l1.stop();
      l2.stop();
      clearTimeout(t);
    };
  }, [badgeOpacity, mascotOpacity, mascotScale, onboardingComplete, reduced, ring1, ring2, router, subOpacity, titleOpacity, titleY]);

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

        <Animated.View style={[styles.badge, { opacity: badgeOpacity }]}>
          <Text style={styles.badgeText}>{tx('startup.badge')}</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 40, letterSpacing: -0.5 },
  sub: { color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_500Medium', fontSize: 16 },
  badge: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  badgeText: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
