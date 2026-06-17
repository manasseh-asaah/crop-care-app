import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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
  { title: 'Meet Flora', body: 'Your smart farming companion — here to keep your crops healthy.', gradient: ['#052E16', '#166534'], accent: '#4ADE80', expression: 'excited', cta: 'Next', pills: ['AI-powered', 'Works offline', 'Free to use'] },
  { title: 'Scan any leaf', body: 'Point your camera at an affected leaf and get a diagnosis in seconds.', gradient: ['#1E3A5F', '#2563EB'], accent: '#93C5FD', expression: 'thinking', cta: 'Next', pills: ['5 crops', '20+ diseases', 'On-device'] },
  { title: 'Weather-smart advice', body: 'Treatment tuned to your local weather and the season you’re in.', gradient: ['#1C1917', '#78716C'], accent: '#FCD34D', expression: 'happy', cta: 'Next', pills: ['Local weather', 'Seasonal tips', 'Smart alerts'] },
  { title: 'In your language', body: 'Use Crop Care in the language you speak best.', gradient: ['#2D1B69', '#6D28D9'], accent: '#C4B5FD', expression: 'happy', cta: 'Start growing 🌱', pills: ['English', 'Twi', 'Ewe · Ga · more'] },
];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const setOnboardingComplete = useAppStore((s) => s.setOnboardingComplete);
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [index, setIndex] = useState(0);

  const last = index === SLIDES.length - 1;
  const current = SLIDES[index];

  function finish() {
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
    <View style={{ flex: 1, backgroundColor: SLIDES[0].gradient[0] }}>
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {SLIDES.map((slide) => (
          <View key={slide.title} style={{ width }}>
            <LinearGradient colors={slide.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 28, paddingTop: insets.top + 60, paddingBottom: 220 }}>
              <View style={styles.illust}>
                <FloraMascot size={124} expression={slide.expression} />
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
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingBottom: insets.bottom + 24, gap: 22 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {SLIDES.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotW = scrollX.interpolate({ inputRange, outputRange: [8, 28, 8], extrapolate: 'clamp' });
            const dotO = scrollX.interpolate({ inputRange, outputRange: [0.4, 1, 0.4], extrapolate: 'clamp' });
            return <Animated.View key={i} style={{ height: 8, borderRadius: 4, width: dotW, opacity: dotO, backgroundColor: '#FFFFFF' }} />;
          })}
        </View>

        <Pressable onPress={next} style={styles.cta}>
          <Text style={[styles.ctaText, { color: current.gradient[1] }]}>{current.cta}</Text>
          {last ? <Check size={20} color={current.gradient[1]} /> : <ArrowRight size={20} color={current.gradient[1]} />}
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
