import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Check } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '@/core/store/appStore';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { getServices } from '@/services/registry';

type Expr = 'happy' | 'excited' | 'thinking' | 'sleepy';

interface SlideText {
  title: string;
  body: string;
  cta: string;
  pills: string[];
}

const VISUALS: { gradient: [string, string]; expression: Expr }[] = [
  { gradient: ['#052E16', '#166534'], expression: 'excited' },
  { gradient: ['#1E3A5F', '#2563EB'], expression: 'thinking' },
  { gradient: ['#1C1917', '#78716C'], expression: 'happy' },
  { gradient: ['#2D1B69', '#6D28D9'], expression: 'happy' },
];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t: tx } = useTranslation();
  const setOnboardingComplete = useAppStore((s) => s.setOnboardingComplete);
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [index, setIndex] = useState(0);

  const slides = tx('onboarding.slides', { returnObjects: true }) as SlideText[];
  const last = index === slides.length - 1;
  const current = slides[index];

  function finish() {
    getServices().analytics.track('onboarding_completed');
    setOnboardingComplete(true);
    router.replace('/home');
  }

  function next() {
    if (last) {
      finish();
      return;
    }
    scrollRef.current?.scrollTo({ x: (index + 1) * width, animated: true });
  }

  return (
    <View style={{ flex: 1, backgroundColor: VISUALS[0].gradient[0] }}>
      <StatusBar style="light" />
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {slides.map((slide, i) => (
          <View key={i} style={{ width }}>
            <LinearGradient colors={VISUALS[i].gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 28, paddingTop: insets.top + 60, paddingBottom: 220 }}>
              <View style={styles.illust}>
                <FloraMascot size={124} expression={VISUALS[i].expression} />
              </View>
              <View style={{ alignItems: 'center', gap: 12 }}>
                <Text style={styles.title}>{slide.title}</Text>
                <Text style={styles.body}>{slide.body}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                {slide.pills.map((p) => (
                  <View key={p} style={styles.pill}>
                    <Text style={styles.pillText}>{p}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ))}
      </Animated.ScrollView>

      <Pressable onPress={finish} style={[styles.skip, { top: insets.top + 8 }]}>
        <Text style={styles.skipText}>{tx('onboarding.skip')}</Text>
      </Pressable>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingBottom: insets.bottom + 24, gap: 22 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {slides.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotW = scrollX.interpolate({ inputRange, outputRange: [8, 28, 8], extrapolate: 'clamp' });
            const dotO = scrollX.interpolate({ inputRange, outputRange: [0.4, 1, 0.4], extrapolate: 'clamp' });
            return <Animated.View key={i} style={{ height: 8, borderRadius: 4, width: dotW, opacity: dotO, backgroundColor: '#FFFFFF' }} />;
          })}
        </View>

        <Pressable onPress={next} style={styles.cta}>
          <Text style={[styles.ctaText, { color: VISUALS[index].gradient[1] }]}>{current.cta}</Text>
          {last ? <Check size={20} color={VISUALS[index].gradient[1]} /> : <ArrowRight size={20} color={VISUALS[index].gradient[1]} />}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  skip: { position: 'absolute', right: 16, zIndex: 5, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999 },
  skipText: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  illust: { width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 28, textAlign: 'center' },
  body: { color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 320 },
  pill: { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.14)', borderWidth: 1, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  pillText: { color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontSize: 13 },
  cta: { backgroundColor: '#FFFFFF', height: 58, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 8 },
  ctaText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
});
