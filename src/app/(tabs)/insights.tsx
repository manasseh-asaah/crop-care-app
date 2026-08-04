import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, Droplets, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { severityColors } from '@/core/theme/tokens';
import { useCard, useTheme } from '@/core/theme/useTheme';
import type { Scan } from '@/core/types';
import { CropIcon } from '@/core/ui/CropIcon';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { Stagger } from '@/core/ui/Stagger';
import { useAuth } from '@/features/auth/AuthProvider';
import { useWeather } from '@/features/enrichment/useWeather';
import { computeInsights, deriveActions } from '@/features/insights/stats';
import { listScans } from '@/lib/db';

const PERIOD_DAYS = [7, 30, 90];

export default function Insights() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const periods = tx('insights.periods', { returnObjects: true }) as string[];
  const [period, setPeriod] = useState(0);
  const [scans, setScans] = useState<Scan[]>([]);
  const weather = useWeather();
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listScans(owner).then((s) => {
        if (active) setScans(s);
      });
      return () => {
        active = false;
      };
    }, [owner]),
  );

  const data = useMemo(() => computeInsights(scans, PERIOD_DAYS[period]), [scans, period]);
  const highHumidity = (weather.data?.humidity ?? 0) >= 80;
  const actions = useMemo(() => deriveActions(data, highHumidity), [data, highHumidity]);

  const card = useCard();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24, gap: 18 }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26 }}>{tx('insights.title')}</Text>

        <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: c.border }}>
          {periods.map((p, i) => (
            <Pressable key={p} onPress={() => setPeriod(i)} accessibilityRole="button" accessibilityState={{ selected: period === i }} style={{ flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: 9, backgroundColor: period === i ? c.primary : 'transparent', alignItems: 'center' }}>
              <Text style={{ color: period === i ? c.onPrimary : c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{p}</Text>
            </Pressable>
          ))}
        </View>

        {data.total === 0 ? (
          <View style={[card, { alignItems: 'center', paddingVertical: 40, gap: 14 }]}>
            <FloraMascot size={96} expression="sleepy" />
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 280 }}>{tx('insights.empty')}</Text>
          </View>
        ) : (
          <>
            <Stagger delay={60}>
            <View style={[card, { backgroundColor: c.successBg, borderWidth: 1, borderColor: c.successBg }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: c.successFg, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('insights.healthScore')}</Text>
                {data.healthScoreDelta != null && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {data.healthScoreDelta >= 0 ? <TrendingUp size={13} color={c.success} /> : <TrendingDown size={13} color={c.danger} />}
                    <Text style={{ color: data.healthScoreDelta >= 0 ? c.success : c.danger, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>
                      {data.healthScoreDelta >= 0 ? '+' : ''}{data.healthScoreDelta}%
                    </Text>
                  </View>
                )}
              </View>
              <Text style={{ color: c.successFg, fontFamily: 'Inter_700Bold', fontSize: 44, marginTop: 6 }}>
                {data.healthScore != null ? `${data.healthScore}%` : '—'}
              </Text>
            </View>
            </Stagger>

            <Stagger delay={140}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={[card, { flex: 1, backgroundColor: c.infoBg }]}>
                {data.healthyDelta != null && (
                  <Text style={{ color: c.infoFg, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>
                    {data.healthyDelta >= 0 ? '+' : ''}{data.healthyDelta}
                  </Text>
                )}
                <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 30, marginTop: 6 }}>{data.healthyCount}</Text>
                <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx('insights.healthyCrops')}</Text>
              </View>
              <View style={[card, { flex: 1, backgroundColor: c.dangerBg }]}>
                {data.atRiskDelta != null && (
                  <Text style={{ color: data.atRiskDelta > 0 ? c.danger : c.success, fontFamily: 'Inter_600SemiBold', fontSize: 12 }}>
                    {data.atRiskDelta >= 0 ? '+' : ''}{data.atRiskDelta}
                  </Text>
                )}
                <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 30, marginTop: 6 }}>{data.atRiskCount}</Text>
                <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx('insights.atRisk')}</Text>
              </View>
            </View>
            </Stagger>

            <Stagger delay={220}>
            <View style={{ gap: 12 }}>
              <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17 }}>{tx('insights.diseaseTrends')}</Text>
              {data.trends.length === 0 ? (
                <View style={[card, { alignItems: 'center', paddingVertical: 22 }]}>
                  <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 14 }}>{tx('insights.noDisease')}</Text>
                </View>
              ) : (
                data.trends.map((row) => {
                  const sc = severityColors(row.severity, c);
                  return (
                    <View key={row.key} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                      <CropIcon crop={row.crop} size={42} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx(row.nameKey, { defaultValue: row.name })}</Text>
                        <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx('insights.cases', { count: row.cases })}</Text>
                      </View>
                      {row.delta !== 0 && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          {row.delta > 0 ? <TrendingUp size={15} color={c.danger} /> : <TrendingDown size={15} color={c.success} />}
                          <Text style={{ color: row.delta > 0 ? c.danger : c.success, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>
                            {row.delta > 0 ? '+' : ''}{row.delta}
                          </Text>
                        </View>
                      )}
                      <View style={{ backgroundColor: sc.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                        <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${row.severity}`)}</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
            </Stagger>

            {actions.length > 0 && (
              <Stagger delay={300}>
              <View style={{ gap: 12 }}>
                <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17 }}>{tx('insights.recommendedActions')}</Text>
                {actions.map((a) => {
                  const humidity = a.type === 'humidity';
                  const title = humidity ? tx('insights.actions.humidityTitle') : tx(`insights.actions.${a.type}Title`, { crop: tx(a.cropKey, { defaultValue: a.crop }) });
                  const body = humidity ? tx('insights.actions.humidityBody') : tx(`insights.actions.${a.type}Body`, { name: tx(a.nameKey, { defaultValue: a.name }), count: a.cases });
                  return (
                    <View key={title} style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: humidity ? c.infoBg : c.warningBg, alignItems: 'center', justifyContent: 'center' }}>
                        {humidity ? <Droplets size={20} color={c.info} /> : <AlertTriangle size={20} color={c.warning} />}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{title}</Text>
                        <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18 }}>{body}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
              </Stagger>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
