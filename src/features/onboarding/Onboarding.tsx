import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../../core/theme/useTheme';
import { Button } from '../../core/ui/Button';
import { Text } from '../../core/ui/Text';

interface Slide {
  emoji: string;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  { emoji: '📷', title: 'Scan a leaf', body: 'Point your camera at an affected leaf to begin.' },
  { emoji: '🔬', title: 'Instant diagnosis', body: 'Crop Care identifies the disease in seconds — even offline.' },
  { emoji: '🌱', title: 'Care plan', body: 'Get treatment advice tailored to your crop and the weather.' },
];

export function Onboarding({ onFinish }: { onFinish: () => void }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const ref = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;

  function next() {
    const i = Math.min(index + 1, SLIDES.length - 1);
    ref.current?.scrollTo({ x: i * width, animated: true });
    setIndex(i);
  }

  return (
    <SafeAreaView style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.bg, zIndex: 9 }]}>
      <Pressable onPress={onFinish} style={{ alignSelf: 'flex-end', padding: t.spacing.lg }}>
        <Text variant="label" muted>
          Skip
        </Text>
      </Pressable>

      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={{ flex: 1 }}
      >
        {SLIDES.map((s) => (
          <View
            key={s.title}
            style={{ width, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl, gap: t.spacing.xl }}
          >
            <View
              style={{
                width: 168,
                height: 168,
                borderRadius: 84,
                backgroundColor: t.colors.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: t.colors.primary,
              }}
            >
              <Text style={{ fontSize: 76 }}>{s.emoji}</Text>
            </View>
            <View style={{ gap: t.spacing.sm }}>
              <Text variant="title" center>
                {s.title}
              </Text>
              <Text variant="body" muted center style={{ maxWidth: 300 }}>
                {s.body}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: t.spacing.lg }}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={{
              height: 8,
              borderRadius: 4,
              width: i === index ? 22 : 8,
              backgroundColor: i === index ? t.colors.primary : t.colors.border,
            }}
          />
        ))}
      </View>

      <View style={{ padding: t.spacing.xl, gap: t.spacing.md }}>
        {last ? (
          <>
            <Button title="Continue without an account" onPress={onFinish} fullWidth />
            <Button title="Create an account" variant="ghost" onPress={onFinish} fullWidth />
          </>
        ) : (
          <Button title="Next" onPress={next} fullWidth />
        )}
      </View>
    </SafeAreaView>
  );
}
