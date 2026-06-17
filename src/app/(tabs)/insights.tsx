import { AlertTriangle, ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PERIODS = ['7 Days', '30 Days', '3 Months'];

const TRENDS = [
  { disease: 'Cassava mosaic', cases: 18, delta: '+4', up: true, severity: 'High' },
  { disease: 'Maize leaf spot', cases: 11, delta: '-2', up: false, severity: 'Moderate' },
  { disease: 'Tomato late blight', cases: 7, delta: '+1', up: true, severity: 'Moderate' },
];

const ACTIONS = [
  { title: 'Inspect cocoa pods', body: 'Humidity is high — check for early anthracnose.', priority: 'High' },
  { title: 'Scout maize block B', body: 'Leaf spot trending up this week.', priority: 'Medium' },
];

const SEV: Record<string, { bg: string; fg: string }> = {
  High: { bg: '#FEE2E2', fg: '#DC2626' },
  Moderate: { bg: '#FEF3C7', fg: '#D97706' },
  Medium: { bg: '#FEF3C7', fg: '#D97706' },
};

export default function Insights() {
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState(0);

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24, gap: 18 }}>
        <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 26 }}>Insights</Text>

        <View style={{ flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 4, borderWidth: 1, borderColor: '#E5E7EB' }}>
          {PERIODS.map((p, i) => (
            <Pressable key={p} onPress={() => setPeriod(i)} style={{ flex: 1, paddingVertical: 9, borderRadius: 9, backgroundColor: period === i ? '#16A34A' : 'transparent', alignItems: 'center' }}>
              <Text style={{ color: period === i ? '#FFFFFF' : '#6B7280', fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{p}</Text>
            </Pressable>
          ))}
        </View>

        {/* health score */}
        <View style={[card, { backgroundColor: '#F0FDF4', borderColor: '#DCFCE7', borderWidth: 1 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: '#15803D', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>Farm health score</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
              <TrendingUp size={13} color="#16A34A" />
              <Text style={{ color: '#16A34A', fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>+5%</Text>
            </View>
          </View>
          <Text style={{ color: '#14532D', fontFamily: 'Inter_700Bold', fontSize: 44, marginTop: 6 }}>87%</Text>
        </View>

        {/* stats grid */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <MetricCard tint="#EFF6FF" value="142" label="Healthy crops" delta="+8" up color="#2563EB" />
          <MetricCard tint="#FEF2F2" value="12" label="At risk" delta="-3" up={false} color="#DC2626" />
        </View>

        {/* trends */}
        <View style={{ gap: 12 }}>
          <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 17 }}>Disease trends</Text>
          {TRENDS.map((t) => {
            const sev = SEV[t.severity];
            return (
              <View key={t.disease} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#111827', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{t.disease}</Text>
                  <Text style={{ color: '#6B7280', fontFamily: 'Inter_400Regular', fontSize: 13 }}>{t.cases} cases</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {t.up ? <TrendingUp size={15} color="#DC2626" /> : <TrendingDown size={15} color="#16A34A" />}
                  <Text style={{ color: t.up ? '#DC2626' : '#16A34A', fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{t.delta}</Text>
                </View>
                <View style={{ backgroundColor: sev.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                  <Text style={{ color: sev.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{t.severity}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* actions */}
        <View style={{ gap: 12 }}>
          <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 17 }}>Recommended actions</Text>
          {ACTIONS.map((a) => {
            const sev = SEV[a.priority];
            return (
              <View key={a.title} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#FEF9C3', alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={20} color="#A16207" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#111827', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{a.title}</Text>
                  <Text style={{ color: '#6B7280', fontFamily: 'Inter_400Regular', fontSize: 13 }}>{a.body}</Text>
                </View>
                <View style={{ backgroundColor: sev.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                  <Text style={{ color: sev.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{a.priority}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function MetricCard({ tint, value, label, delta, up, color }: { tint: string; value: string; label: string; delta: string; up: boolean; color: string }) {
  return (
    <View style={[card, { flex: 1, backgroundColor: tint }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {up ? <ArrowUpRight size={15} color={color} /> : <TrendingDown size={15} color={color} />}
        <Text style={{ color, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>{delta}</Text>
      </View>
      <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 30, marginTop: 6 }}>{value}</Text>
      <Text style={{ color: '#6B7280', fontFamily: 'Inter_400Regular', fontSize: 13 }}>{label}</Text>
    </View>
  );
}

const card = {
  backgroundColor: '#FFFFFF',
  borderRadius: 18,
  padding: 16,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 8,
  elevation: 2,
} as const;
