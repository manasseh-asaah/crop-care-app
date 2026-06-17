import { useRouter } from 'expo-router';
import { Calendar, Filter, Search } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const GROUPS = [
  {
    label: 'Today',
    items: [
      { id: 'cassava-mosaic', emoji: '🌿', crop: 'Cassava', disease: 'Mosaic disease', time: '08:14', severity: 'High' },
      { id: 'maize-leaf-spot', emoji: '🌽', crop: 'Maize', disease: 'Leaf spot', time: '07:02', severity: 'Moderate' },
    ],
  },
  {
    label: 'Yesterday',
    items: [
      { id: 'tomato-healthy', emoji: '🍅', crop: 'Tomato', disease: 'Healthy', time: '17:40', severity: 'Good' },
      { id: 'cassava-mosaic', emoji: '🥜', crop: 'Cashew', disease: 'Anthracnose', time: '11:23', severity: 'Moderate' },
    ],
  },
];

const SEV: Record<string, { bg: string; fg: string }> = {
  High: { bg: '#FEE2E2', fg: '#DC2626' },
  Moderate: { bg: '#FEF3C7', fg: '#D97706' },
  Good: { bg: '#DCFCE7', fg: '#16A34A' },
};

export default function History() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24, gap: 16 }}>
        <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 26 }}>History</Text>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 12, height: 46 }}>
            <Search size={18} color="#9CA3AF" />
            <Text style={{ color: '#9CA3AF', fontFamily: 'Inter_400Regular', fontSize: 14 }}>Search scans</Text>
          </View>
          <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' }}>
            <Filter size={18} color="#374151" />
          </View>
        </View>

        {GROUPS.map((group) => (
          <View key={group.label} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} color="#6B7280" />
              <Text style={{ color: '#6B7280', fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{group.label}</Text>
            </View>
            {group.items.map((it, idx) => {
              const sev = SEV[it.severity];
              return (
                <Pressable key={`${it.id}-${idx}`} onPress={() => router.push(`/disease/${it.id}`)}>
                  <View style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                    <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 26 }}>{it.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#111827', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{it.disease}</Text>
                      <Text style={{ color: '#6B7280', fontFamily: 'Inter_400Regular', fontSize: 13 }}>{it.crop} · {it.time}</Text>
                    </View>
                    <View style={{ backgroundColor: sev.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                      <Text style={{ color: sev.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{it.severity}</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const card = {
  backgroundColor: '#FFFFFF',
  borderRadius: 16,
  padding: 12,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 8,
  elevation: 2,
} as const;
