import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { severityColors, type Severity } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';

const TRENDS = [
  { disease: 'Cassava mosaic', cases: 18, delta: '+4', up: true, sev: 'high' as Severity },
  { disease: 'Maize leaf spot', cases: 11, delta: '-2', up: false, sev: 'moderate' as Severity },
  { disease: 'Tomato late blight', cases: 7, delta: '+1', up: true, sev: 'moderate' as Severity },
];

const ACTIONS = [
  { title: 'Inspect cocoa pods', body: 'Humidity is high — check for early anthracnose.', sev: 'high' as Severity },
  { title: 'Scout maize block B', body: 'Leaf spot trending up this week.', sev: 'moderate' as Severity },
];

export default function Insights() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const periods = tx('insights.periods', { returnObjects: true }) as string[];
  const [period, setPeriod] = useState(0);

  const card = {
    backgroundColor: c.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: t.dark ? 1 : 0,
    borderColor: c.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: t.dark ? 0 : 0.05,
    shadowRadius: 8,
    elevation: t.dark ? 0 : 2,
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24, gap: 18 }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26 }}>{tx('insights.title')}</Text>

        <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: c.border }}>
          {periods.map((p, i) => (
            <Pressable key={p} onPress={() => setPeriod(i)} style={{ flex: 1, paddingVertical: 9, borderRadius: 9, backgroundColor: period === i ? c.primary : 'transparent', alignItems: 'center' }}>
              <Text style={{ color: period === i ? c.onPrimary : c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{p}</Text>
            </Pressable>
          ))}
        </View>

        <View style={[card, { backgroundColor: c.successBg, borderWidth: 1, borderColor: c.successBg }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: c.success, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('insights.healthScore')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <TrendingUp size={13} color={c.success} />
              <Text style={{ color: c.success, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>+5%</Text>
            </View>
          </View>
          <Text style={{ color: c.success, fontFamily: 'Inter_700Bold', fontSize: 44, marginTop: 6 }}>87%</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={[card, { flex: 1, backgroundColor: c.infoBg }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <ArrowUpRight size={15} color={c.info} />
              <Text style={{ color: c.info, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>+8</Text>
            </View>
            <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 30, marginTop: 6 }}>142</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx('insights.healthyCrops')}</Text>
          </View>
          <View style={[card, { flex: 1, backgroundColor: c.dangerBg }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <TrendingDown size={15} color={c.danger} />
              <Text style={{ color: c.danger, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>-3</Text>
            </View>
            <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 30, marginTop: 6 }}>12</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx('insights.atRisk')}</Text>
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17 }}>{tx('insights.diseaseTrends')}</Text>
          {TRENDS.map((row) => {
            const sc = severityColors(row.sev, c);
            return (
              <View key={row.disease} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{row.disease}</Text>
                  <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx('insights.cases', { count: row.cases })}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {row.up ? <TrendingUp size={15} color={c.danger} /> : <TrendingDown size={15} color={c.success} />}
                  <Text style={{ color: row.up ? c.danger : c.success, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{row.delta}</Text>
                </View>
                <View style={{ backgroundColor: sc.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                  <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${row.sev}`)}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={{ gap: 12 }}>
          <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17 }}>{tx('insights.recommendedActions')}</Text>
          {ACTIONS.map((a) => {
            const sc = severityColors(a.sev, c);
            return (
              <View key={a.title} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.warningBg, alignItems: 'center', justifyContent: 'center' }}>
                  <AlertTriangle size={20} color={c.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{a.title}</Text>
                  <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{a.body}</Text>
                </View>
                <View style={{ backgroundColor: sc.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                  <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${a.sev}`)}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
