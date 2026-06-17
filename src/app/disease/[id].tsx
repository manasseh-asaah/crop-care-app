import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2, Share2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
    crop: 'Cassava',
    emoji: '🌿',
    name: 'Cassava Mosaic Disease',
    scientific: 'Begomovirus spp.',
    severity: 'High',
    confidence: 93,
    description:
      'A viral disease spread by whiteflies that mottles and distorts leaves, cutting into tuber yield if left unchecked.',
    symptoms: ['Yellow-green mosaic patterns on leaves', 'Leaf distortion and curling', 'Stunted growth', 'Reduced root size'],
    recommendations: ['Remove and destroy infected plants', 'Plant resistant or certified clean cuttings', 'Control whiteflies', 'Never replant from infected stems'],
  },
  'maize-leaf-spot': {
    crop: 'Maize',
    emoji: '🌽',
    name: 'Maize Leaf Spot',
    scientific: 'Cercospora zeae-maydis',
    severity: 'Moderate',
    confidence: 90,
    description: 'A fungal disease causing long grey-brown lesions that reduce the leaf area available for photosynthesis.',
    symptoms: ['Long rectangular grey lesions', 'Lesions run parallel to veins', 'Premature drying of leaves'],
    recommendations: ['Apply a suitable fungicide if severe', 'Rotate with non-host crops', 'Improve spacing for airflow', 'Clear crop residue after harvest'],
  },
  'tomato-healthy': {
    crop: 'Tomato',
    emoji: '🍅',
    name: 'Healthy',
    scientific: '—',
    severity: 'Good',
    confidence: 97,
    description: 'No disease detected — this tomato leaf looks healthy. Keep up the good practices.',
    symptoms: ['Even green colour', 'No spots or lesions', 'Firm, intact leaf'],
    recommendations: ['Keep monitoring weekly', 'Maintain consistent watering', 'Watch for early blight in humid spells'],
  },
};

const FALLBACK: DiseaseInfo = {
  crop: 'Crop',
  emoji: '🌱',
  name: 'Diagnosis',
  scientific: '—',
  severity: 'Moderate',
  confidence: 0,
  description: 'Details for this diagnosis are not available offline.',
  symptoms: [],
  recommendations: [],
};

const SEV: Record<string, [string, string]> = {
  High: ['#7F1D1D', '#DC2626'],
  Moderate: ['#78350F', '#D97706'],
  Good: ['#14532D', '#16A34A'],
};

export default function DiseaseDetail() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const info = (id && DATA[id]) || FALLBACK;
  const [g1, g2] = SEV[info.severity];

  const uiOpacity = useRef(new Animated.Value(0)).current;
  const [showUI, setShowUI] = useState(false);
  useEffect(() => {
    const tm = setTimeout(() => {
      setShowUI(true);
      Animated.timing(uiOpacity, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    }, 400);
    return () => clearTimeout(tm);
  }, [uiOpacity]);

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <LinearGradient colors={[g1, g2]} style={{ height: 320, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 110 }}>{info.emoji}</Text>
      </LinearGradient>

      {showUI && (
        <Animated.View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', opacity: uiOpacity }}>
          <Pressable onPress={() => router.back()} style={iconBtn}>
            <ArrowLeft size={22} color="#FFFFFF" />
          </Pressable>
          <Pressable style={iconBtn}>
            <Share2 size={20} color="#FFFFFF" />
          </Pressable>
        </Animated.View>
      )}

      <ScrollView
        style={{ flex: 1, marginTop: -24 }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 22, paddingHorizontal: 20 }}>
          <Text style={{ color: '#6B7280', fontFamily: 'Inter_500Medium', fontSize: 14 }}>{info.crop}</Text>
          <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 26, marginTop: 2 }}>{info.name}</Text>
          {info.scientific !== '—' && (
            <Text style={{ color: '#9CA3AF', fontFamily: 'Inter_400Regular', fontSize: 14, fontStyle: 'italic', marginTop: 2 }}>{info.scientific}</Text>
          )}

          <View style={{ flexDirection: 'row', marginTop: 20, marginBottom: 8, backgroundColor: '#F8FAFC', borderRadius: 16, paddingVertical: 14 }}>
            <StatCol label="Confidence" value={`${info.confidence}%`} />
            <VDiv />
            <StatCol label="Affected" value="Leaf" />
            <VDiv />
            <StatCol label="Status" value={info.severity === 'Good' ? 'Healthy' : 'Active'} />
          </View>

          <Section title="Overview">
            <Text style={{ color: '#374151', fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 23 }}>{info.description}</Text>
          </Section>

          {info.symptoms.length > 0 && (
            <Section title="Symptoms">
              <View style={{ gap: 8 }}>
                {info.symptoms.map((s) => (
                  <View key={s} style={{ flexDirection: 'row', gap: 10 }}>
                    <Text style={{ color: g2, fontFamily: 'Inter_700Bold' }}>–</Text>
                    <Text style={{ flex: 1, color: '#374151', fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }}>{s}</Text>
                  </View>
                ))}
              </View>
            </Section>
          )}

          {info.recommendations.length > 0 && (
            <Section title="Actions to take">
              <View style={{ backgroundColor: '#F0FDF4', borderColor: '#DCFCE7', borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={20} color="#16A34A" />
                  <Text style={{ color: '#15803D', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>Recommended plan</Text>
                </View>
                {info.recommendations.map((r, i) => (
                  <View key={r} style={{ flexDirection: 'row', gap: 10 }}>
                    <Text style={{ color: '#16A34A', fontFamily: 'Inter_700Bold', fontSize: 14 }}>{i + 1}.</Text>
                    <Text style={{ flex: 1, color: '#374151', fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22 }}>{r}</Text>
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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 22 }}>
      <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 17, marginBottom: 10 }}>{title}</Text>
      {children}
    </View>
  );
}

function StatCol({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 18 }}>{value}</Text>
      <Text style={{ color: '#6B7280', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

function VDiv() {
  return <View style={{ width: 1, backgroundColor: '#E5E7EB' }} />;
}

const iconBtn = {
  width: 42,
  height: 42,
  borderRadius: 21,
  backgroundColor: 'rgba(0,0,0,0.25)',
  alignItems: 'center',
  justifyContent: 'center',
} as const;
