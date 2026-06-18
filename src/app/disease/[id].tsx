import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, CheckCircle2, Share2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { useTheme } from '@/core/theme/useTheme';
import { FloraMascot } from '@/core/ui/FloraMascot';

interface DiseaseInfo {
  crop: string;
  emoji: string;
  name: string;
  scientific: string;
  severity: 'High' | 'Moderate' | 'Good';
  confidence: number;
  description: string;
  symptoms: string[];
  recommendations: string[];
}

const DATA: Record<string, DiseaseInfo> = {
  'cassava-mosaic': {
    crop: 'Cassava', emoji: '🌿', name: 'Cassava Mosaic Disease', scientific: 'Begomovirus spp.', severity: 'High', confidence: 93,
    description: 'A viral disease spread by whiteflies that mottles and distorts leaves, cutting into tuber yield if left unchecked.',
    symptoms: ['Yellow-green mosaic patterns on leaves', 'Leaf distortion and curling', 'Stunted growth', 'Reduced root size'],
    recommendations: ['Remove and destroy infected plants', 'Plant resistant or certified clean cuttings', 'Control whiteflies', 'Never replant from infected stems'],
  },
  'maize-leaf-spot': {
    crop: 'Maize', emoji: '🌽', name: 'Maize Leaf Spot', scientific: 'Cercospora zeae-maydis', severity: 'Moderate', confidence: 90,
    description: 'A fungal disease causing long grey-brown lesions that reduce the leaf area available for photosynthesis.',
    symptoms: ['Long rectangular grey lesions', 'Lesions run parallel to veins', 'Premature drying of leaves'],
    recommendations: ['Apply a suitable fungicide if severe', 'Rotate with non-host crops', 'Improve spacing for airflow', 'Clear crop residue after harvest'],
  },
  'tomato-healthy': {
    crop: 'Tomato', emoji: '🍅', name: 'Healthy', scientific: '—', severity: 'Good', confidence: 97,
    description: 'No disease detected — this tomato leaf looks healthy. Keep up the good practices.',
    symptoms: ['Even green colour', 'No spots or lesions', 'Firm, intact leaf'],
    recommendations: ['Keep monitoring weekly', 'Maintain consistent watering', 'Watch for early blight in humid spells'],
  },
};

const FALLBACK: DiseaseInfo = {
  crop: 'Crop', emoji: '🌱', name: 'Diagnosis', scientific: '—', severity: 'Moderate', confidence: 0,
  description: 'Details for this diagnosis are not available offline.', symptoms: [], recommendations: [],
};

const HERO: Record<string, [string, string]> = {
  High: ['#7F1D1D', '#DC2626'],
  Moderate: ['#78350F', '#D97706'],
  Good: ['#052E16', '#16A34A'],
};

export default function DiseaseDetail() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const reduced = useReducedMotion();
  const { id } = useLocalSearchParams<{ id: string }>();
  const info = (id && DATA[id]) || FALLBACK;
  const heroGradient = HERO[info.severity];
  const healthy = info.severity === 'Good';

  const uiOpacity = useRef(new Animated.Value(0)).current;
  const [showUI, setShowUI] = useState(false);
  const conf = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Haptics.notificationAsync(healthy ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);

    if (reduced) {
      setShowUI(true);
      uiOpacity.setValue(1);
      conf.setValue(info.confidence);
      return;
    }

    const tm = setTimeout(() => {
      setShowUI(true);
      Animated.timing(uiOpacity, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    }, 400);

    Animated.timing(conf, { toValue: info.confidence, duration: 900, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    Animated.sequence([
      Animated.delay(250),
      Animated.spring(pulse, { toValue: 1.08, friction: 4, useNativeDriver: true }),
      Animated.spring(pulse, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();

    return () => clearTimeout(tm);
  }, [conf, healthy, info.confidence, pulse, uiOpacity, reduced]);

  const barWidth = conf.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }}>
      <StatusBar style="light" />
      <LinearGradient colors={heroGradient} style={{ height: 320, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 104 }}>{info.emoji}</Text>
        {/* Flora reacting, overlapping the sheet edge */}
        <View style={{ position: 'absolute', bottom: 0, right: 24 }}>
          <FloraMascot size={92} expression={healthy ? 'happy' : 'thinking'} />
        </View>
      </LinearGradient>

      {showUI && (
        <Animated.View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', opacity: uiOpacity }}>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tx('a11y.goBack')} style={iconBtn}>
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tx('a11y.shareDiagnosis')} style={iconBtn}>
            <Share2 size={20} color="#FFFFFF" />
          </Pressable>
        </Animated.View>
      )}

      <ScrollView style={{ flex: 1, marginTop: -24 }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 22, paddingHorizontal: 20 }}>
          <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 14 }}>{info.crop}</Text>
          <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26, marginTop: 2 }}>{info.name}</Text>
          {info.scientific !== '—' && (
            <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 14, fontStyle: 'italic', marginTop: 2 }}>{info.scientific}</Text>
          )}

          {/* animated confidence */}
          <View style={{ marginTop: 18 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 13 }}>{tx('disease.confidence')}</Text>
              <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{info.confidence}%</Text>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.surfaceAlt, overflow: 'hidden' }}>
              <Animated.View style={{ height: 8, borderRadius: 4, width: barWidth, backgroundColor: heroGradient[1] }} />
            </View>
          </View>

          <View style={{ flexDirection: 'row', marginTop: 18, backgroundColor: c.surfaceAlt, borderRadius: 16, paddingVertical: 14 }}>
            <StatCol label={tx('disease.affected')} value={tx('disease.leaf')} c={c} />
            <View style={{ width: 1, backgroundColor: c.border }} />
            <Animated.View style={{ flex: 1, alignItems: 'center', transform: [{ scale: pulse }] }}>
              <Text style={{ color: heroGradient[1], fontFamily: 'Inter_700Bold', fontSize: 18 }}>{healthy ? tx('disease.healthy') : tx('disease.active')}</Text>
              <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 }}>{tx('disease.status')}</Text>
            </Animated.View>
            <View style={{ width: 1, backgroundColor: c.border }} />
            <StatCol label={tx('disease.crop')} value={info.crop} c={c} />
          </View>

          <Section title={tx('disease.overview')} c={c}>
            <Text style={{ color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 23 }}>{info.description}</Text>
          </Section>

          {info.symptoms.length > 0 && (
            <Section title={tx('disease.symptoms')} c={c}>
              <View style={{ gap: 8 }}>
                {info.symptoms.map((s) => (
                  <View key={s} style={{ flexDirection: 'row', gap: 10 }}>
                    <Text style={{ color: heroGradient[1], fontFamily: 'Inter_700Bold' }}>–</Text>
                    <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }}>{s}</Text>
                  </View>
                ))}
              </View>
            </Section>
          )}

          {info.recommendations.length > 0 && (
            <Section title={tx('disease.actionsToTake')} c={c}>
              <View style={{ backgroundColor: c.successBg, borderColor: c.successBg, borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={20} color={c.success} />
                  <Text style={{ color: c.success, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('disease.recommendedPlan')}</Text>
                </View>
                {info.recommendations.map((r, i) => (
                  <View key={r} style={{ flexDirection: 'row', gap: 10 }}>
                    <Text style={{ color: c.success, fontFamily: 'Inter_700Bold', fontSize: 14 }}>{i + 1}.</Text>
                    <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }}>{r}</Text>
                  </View>
                ))}
              </View>
            </Section>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Section({ title, children, c }: { title: string; children: React.ReactNode; c: { text: string } }) {
  return (
    <View style={{ marginTop: 22 }}>
      <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17, marginBottom: 10 }}>{title}</Text>
      {children}
    </View>
  );
}

function StatCol({ label, value, c }: { label: string; value: string; c: { text: string; textMuted: string } }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 18 }}>{value}</Text>
      <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

const iconBtn = { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' } as const;
