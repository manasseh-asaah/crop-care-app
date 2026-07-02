import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Droplets, TrendingUp, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import type { Scan } from '@/core/types';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { PressableScale } from '@/core/ui/PressableScale';
import { Stagger } from '@/core/ui/Stagger';
import { useAuth } from '@/features/auth/AuthProvider';
import { deriveAlerts } from '@/features/alerts/alerts';
import { useWeather } from '@/features/enrichment/useWeather';
import { listScans } from '@/lib/db';

export default function Alerts() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const weather = useWeather();
  const { session } = useAuth();
  const [scans, setScans] = useState<Scan[]>([]);

  useEffect(() => {
    let active = true;
    listScans(session.userId ?? 'guest').then((s) => {
      if (active) setScans(s);
    });
    return () => {
      active = false;
    };
  }, [session.userId]);

  const alerts = useMemo(() => deriveAlerts(scans, weather.data), [scans, weather.data]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 24 }}>{tx('alerts.title')}</Text>
        <PressableScale onPress={() => router.back()} accessibilityLabel={tx('a11y.goBack')} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
          <X size={20} color={c.text} />
        </PressableScale>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 14 }} showsVerticalScrollIndicator={false}>
        {alerts.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 48, gap: 14 }}>
            <FloraMascot size={100} expression="happy" />
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 280 }}>{tx('alerts.empty')}</Text>
          </View>
        ) : (
          alerts.map((a, i) => {
            const humidity = a.kind === 'humidity';
            return (
              <Stagger key={humidity ? 'humidity' : `${a.crop}|${a.name}`} delay={i * 70}>
              <View style={{ backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 16, flexDirection: 'row', gap: 14 }}>
                <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: humidity ? c.infoBg : c.warningBg, alignItems: 'center', justifyContent: 'center' }}>
                  {humidity ? <Droplets size={21} color={c.info} /> : <TrendingUp size={21} color={c.warning} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>
                    {humidity ? tx('alerts.humidityTitle', { humidity: a.humidity }) : tx('alerts.trendTitle', { name: a.name })}
                  </Text>
                  <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 3 }}>
                    {humidity ? tx('alerts.humidityBody') : tx('alerts.trendBody', { crop: a.crop, count: a.cases })}
                  </Text>
                </View>
              </View>
              </Stagger>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
