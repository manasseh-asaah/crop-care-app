import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Check } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '@/core/store/appStore';
import { useTheme } from '@/core/theme/useTheme';
import { Button, FloraMascot, Pill, PressableScale, Text } from '@/core/ui';
import { getServices } from '@/services/registry';

type Expr = 'happy' | 'excited' | 'thinking' | 'sleepy';

interface SlideText {
  title: string;
  body: string;
  cta: string;
  pills: string[];
}

// One world, four moods. The palette does not change between slides — the app
// the farmer is about to use looks like this, so the introduction should too.
const EXPRESSIONS: Expr[] = ['excited', 'thinking', 'happy', 'happy'];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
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
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />

      <View style={{ alignItems: 'flex-end', paddingTop: insets.top + t.spacing.sm, paddingHorizontal: t.spacing.gutter }}>
        <PressableScale onPress={finish} accessibilityLabel={tx('onboarding.skip')} hitSlop={12}>
          <Text variant="label" tone="muted">
            {tx('onboarding.skip')}
          </Text>
        </PressableScale>
      </View>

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
          <View key={slide.title} style={{ width }}>
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: t.spacing.xl,
                gap: t.spacing.xl,
              }}
            >
              <View
                style={{
                  width: 184,
                  height: 184,
                  borderRadius: t.radius.pill,
                  backgroundColor: c.successBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FloraMascot size={116} expression={EXPRESSIONS[i] ?? 'happy'} />
              </View>

              <View style={{ alignItems: 'center', gap: t.spacing.md }}>
                <Text variant="title" center>
                  {slide.title}
                </Text>
                <Text variant="body" tone="muted" center style={{ maxWidth: 320 }}>
                  {slide.body}
                </Text>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.spacing.sm }}>
                {slide.pills.map((p) => (
                  <Pill key={p} label={p} />
                ))}
              </View>
            </View>
          </View>
        ))}
      </Animated.ScrollView>

      <View
        style={{
          paddingHorizontal: t.spacing.gutter,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.xl,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: t.spacing.sm }}>
          {slides.map((slide, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotW = scrollX.interpolate({ inputRange, outputRange: [8, 24, 8], extrapolate: 'clamp' });
            const dotO = scrollX.interpolate({ inputRange, outputRange: [0.3, 1, 0.3], extrapolate: 'clamp' });
            return (
              <Animated.View
                key={slide.title}
                style={{ height: 8, borderRadius: t.radius.pill, width: dotW, opacity: dotO, backgroundColor: c.primary }}
              />
            );
          })}
        </View>

        <Button title={current.cta} size="lg" icon={last ? Check : ArrowRight} onPress={next} />
      </View>
    </View>
  );
}
