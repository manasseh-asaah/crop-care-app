import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '@/core/store/appStore';
import { FloraMascot } from '@/core/ui/FloraMascot';

type Expr = 'happy' | 'excited' | 'thinking' | 'sleepy';

interface Slide {
  title: string;
  body: string;
  gradient: [string, string];
  accent: string;
  expression: Expr;
  cta: string;
  pills: string[];
}

const SLIDES: Slide[] = [
  {
    title: 'Meet Flora',
    body: 'Your smart farming companion — here to keep your crops healthy.',
    gradient: ['#052E16', '#166534'],
    accent: '#4ADE80',
    expression: 'excited',
    cta: 'Next',
    pills: ['AI-powered', 'Works offline', 'Free to use'],
  },
  {
    title: 'Scan any leaf',
    body: 'Point your camera at an affected leaf and get a diagnosis in seconds.',
    gradient: ['#1E3A5F', '#2563EB'],
    accent: '#93C5FD',
    expression: 'thinking',
    cta: 'Next',
    pills: ['5 crops', '20+ diseases', 'On-device'],
  },
  {
    title: 'Weather-smart advice',
    body: 'Treatment tuned to your local weather and the season you’re in.',
    gradient: ['#1C1917', '#78716C'],
    accent: '#FCD34D',
    expression: 'happy',
    cta: 'Next',
    pills: ['Local weather', 'Seasonal tips', 'Smart alerts'],
  },
  {
    title: 'In your language',
    body: 'Use Crop Care in the language you speak best.',
    gradient: ['#2D1B69', '#6D28D9'],
    accent: '#C4B5FD',
    expression: 'happy',
    cta: 'Start growing 🌱',
    pills: ['English', 'Twi', 'Ewe · Ga · more'],
  },
];

function Orb({ color, size, left, top, delay }: { color: string; size: number; left: number; top: number; delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 3000, delay, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, v]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -24] });
  const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0.06, 0.16] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: 'absolute', left, top, width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity, transform: [{ translateY }] }}
    />
  );
}

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const setOnboardingComplete = useAppStore((s) => s.setOnboardingComplete);
  const [slide, setSlide] = useState(0);
  const s = SLIDES[slide];
  const last = slide === SLIDES.length - 1;

  const opacity = useRef(new Animated.Value(1)).current;
  const x = useRef(new Animated.Value(0)).current;
  const mascot = useRef(new Animated.Value(1)).current;
  const illust = useRef(new Animated.Value(1)).current;

  function go(i: number) {
    if (i === slide) return;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }),
      Animated.timing(x, { toValue: -24, duration: 160, useNativeDriver: true }),
      Animated.timing(mascot, { toValue: 0.75, duration: 160, useNativeDriver: true }),
      Animated.timing(illust, { toValue: 0.85, duration: 160, useNativeDriver: true }),
    ]).start(() => {
      setSlide(i);
      x.setValue(32);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(x, { toValue: 0, friction: 7, tension: 70, useNativeDriver: true }),
        Animated.spring(mascot, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
        Animated.spring(illust, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      ]).start();
    });
  }

  function finish() {
    setOnboardingComplete(true);
    router.replace('/home');
  }

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={s.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Orb color={s.accent} size={220} left={-60} top={120} delay={0} />
      <Orb color={s.accent} size={160} left={260} top={80} delay={900} />
      <Orb color={s.accent} size={120} left={40} top={520} delay={1800} />

      <Pressable onPress={finish} style={[styles.skip, { top: insets.top + 8 }]}>
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      <View style={{ flex: 1, paddingTop: insets.top + 64, paddingBottom: insets.bottom + 24, paddingHorizontal: 24, justifyContent: 'space-between' }}>
        <Animated.View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, opacity, transform: [{ translateX: x }] }}>
          <Animated.View style={[styles.illust, { transform: [{ scale: illust }] }]}>
            <Animated.View style={{ transform: [{ scale: mascot }] }}>
              <FloraMascot size={124} expression={s.expression} />
            </Animated.View>
          </Animated.View>

          <View style={{ alignItems: 'center', gap: 12 }}>
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {s.pills.map((p) => (
              <View key={p} style={styles.pill}>
                <Text style={styles.pillText}>{p}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <View style={{ gap: 22 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
            {SLIDES.map((_, i) => (
              <Pressable key={i} onPress={() => go(i)} hitSlop={8}>
                <View
                  style={{
                    height: 8,
                    borderRadius: 4,
                    width: i === slide ? 28 : 8,
                    backgroundColor: i === slide ? '#FFFFFF' : 'rgba(255,255,255,0.35)',
                  }}
                />
              </Pressable>
            ))}
          </View>

          <Pressable onPress={() => (last ? finish() : go(slide + 1))} style={styles.cta}>
            <Text style={[styles.ctaText, { color: s.gradient[1] }]}>{s.cta}</Text>
            {last ? <Check size={20} color={s.gradient[1]} /> : <ArrowRight size={20} color={s.gradient[1]} />}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skip: {
    position: 'absolute',
    right: 16,
    zIndex: 5,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  skipText: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  illust: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 28, textAlign: 'center' },
  body: { color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 320 },
  pill: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  pillText: { color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontSize: 13 },
  cta: {
    backgroundColor: '#FFFFFF',
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  ctaText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
});
