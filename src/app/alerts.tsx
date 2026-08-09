import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Droplets, TrendingUp, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { severityColors, type Severity } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { PressableScale } from '@/core/ui/PressableScale';
import { Stagger } from '@/core/ui/Stagger';
import { isTreated, RISK_SEVERITY, useFarmAlerts, type FarmAlertItem } from '@/features/alerts/useFarmAlerts';

export default function Alerts() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const { data, isPending } = useFarmAlerts();
  const alerts = data ?? [];
  const loading = isPending;

  // Title, body and severity for each kind of alert.
  function present(a: FarmAlertItem): { title: string; body: string; severity: Severity } {
    if (a.kind === 'risk') {
      return {
        title: `${tx(`crops.${a.crop}`)} — ${tx(`diseaseNames.${a.disease}`)}`,
        body: tx(`alerts.rules.${a.messageKey}`),
        severity: RISK_SEVERITY[a.riskLevel],
      };
    }
    if (a.kind === 'humidity') {
      return {
        title: tx('alerts.humidityTitle', { humidity: a.humidity }),
        body: tx('alerts.humidityBody'),
        severity: 'moderate',
      };
    }
    return {
      title: tx('alerts.trendTitle', { name: tx(a.nameKey, { defaultValue: a.name }) }),
      body: tx('alerts.trendBody', {
        crop: tx(a.cropKey, { defaultValue: a.crop }),
        count: a.cases,
      }),
      severity: 'moderate',
    };
  }

  function iconFor(kind: FarmAlertItem['kind'], color: string) {
    if (kind === 'humidity') return <Droplets size={21} color={color} />;
    if (kind === 'trend') return <TrendingUp size={21} color={color} />;
    return <AlertTriangle size={21} color={color} />;
  }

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
        {loading ? (
          <View style={{ paddingVertical: 48, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={c.primary} />
          </View>
        ) : alerts.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 48, gap: 14 }}>
            <FloraMascot size={100} expression="happy" />
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 280 }}>{tx('alerts.empty')}</Text>
          </View>
        ) : (
          alerts.map((alert, i) => {
            const { title, body, severity } = present(alert);
            const done = isTreated(alert);
            const sc = severityColors(severity, c);
            const bgColor = done ? c.successBg : sc.bg;
            const iconColor = done ? c.success : sc.fg;

            return (
              <Stagger key={alert.id} delay={i * 70}>
                <View style={{ backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 16, flexDirection: 'row', gap: 14, opacity: done ? 0.7 : 1 }}>
                  <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: bgColor, alignItems: 'center', justifyContent: 'center' }}>
                    {done ? <CheckCircle2 size={21} color={iconColor} /> : iconFor(alert.kind, iconColor)}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{title}</Text>
                      {!done && (
                        <View style={{ backgroundColor: sc.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 }}>
                          <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${severity}`)}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 3 }}>{body}</Text>
                    {done && (
                      <Text style={{ color: c.successFg, fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 6 }}>{tx('treatments.treated')}</Text>
                    )}
                    {/* Acting on this advice means spraying, and that spray has
                        no scan attached, so the disease screen cannot catch it.
                        Offered here, with the crop already known. */}
                    {alert.kind === 'risk' && !done && (
                      <PressableScale
                        onPress={() => router.push({ pathname: '/treatments/log', params: { crop: alert.crop } })}
                        haptic="medium"
                        accessibilityLabel={tx('treatments.logThis')}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, marginTop: 12, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceAlt }}
                      >
                        <ClipboardCheck size={16} color={c.primaryText} />
                        <Text style={{ color: c.primaryText, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx('treatments.logThis')}</Text>
                      </PressableScale>
                    )}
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
