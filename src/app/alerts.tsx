import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Droplets, TrendingUp } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '@/core/store/appStore';
import { severityColors, type Severity } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';
import { Button, Card, EmptyState, Pill, StackHeader, Stagger, Text } from '@/core/ui';
import { isTreated, RISK_SEVERITY, useFarmAlerts, type FarmAlertItem } from '@/features/alerts/useFarmAlerts';

export default function Alerts() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const { data, isPending } = useFarmAlerts();
  const alerts = data ?? [];
  const markAlertsSeen = useAppStore((s) => s.markAlertsSeen);

  // Opening the list is reading it. Storing exactly what is on screen also
  // forgets ids that have since expired, so a risk that lifts and returns
  // later counts as new again.
  useEffect(() => {
    if (!data) return;
    markAlertsSeen(data.map((a) => a.id));
  }, [data, markAlertsSeen]);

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
      body: tx('alerts.trendBody', { crop: tx(a.cropKey, { defaultValue: a.crop }), count: a.cases }),
      severity: 'moderate',
    };
  }

  function iconFor(kind: FarmAlertItem['kind'], color: string) {
    if (kind === 'humidity') return <Droplets size={20} color={color} />;
    if (kind === 'trend') return <TrendingUp size={20} color={color} />;
    return <AlertTriangle size={20} color={color} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StackHeader title={tx('alerts.title')} onBack={() => router.back()} backLabel={tx('a11y.goBack')} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingTop: t.spacing.sm,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.md,
        }}
      >
        {isPending ? (
          <View style={{ paddingVertical: t.spacing.xxxl, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={c.primary} />
          </View>
        ) : alerts.length === 0 ? (
          <EmptyState body={tx('alerts.empty')} expression="happy" />
        ) : (
          alerts.map((alert, i) => {
            const { title, body, severity } = present(alert);
            const done = isTreated(alert);
            const sc = severityColors(severity, c);
            const iconColor = done ? c.successFg : sc.fg;

            return (
              <Stagger key={alert.id} delay={Math.min(i, 2) * 80}>
                <Card style={{ gap: t.spacing.sm, opacity: done ? 0.72 : 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
                    {done ? <CheckCircle2 size={20} color={iconColor} /> : iconFor(alert.kind, iconColor)}
                    <Text variant="label" style={{ flex: 1 }}>
                      {title}
                    </Text>
                    <Pill
                      label={done ? tx('treatments.treated') : tx(`severity.${severity}`)}
                      tone={done ? 'good' : severity}
                    />
                  </View>
                  <Text variant="caption" tone="muted">
                    {body}
                  </Text>
                  {/* Acting on this advice means spraying, and that spray has no
                      scan attached, so the result screen cannot catch it. It is
                      offered here, with the crop already known. */}
                  {alert.kind === 'risk' && !done && (
                    <Button
                      title={tx('treatments.logThis')}
                      icon={ClipboardCheck}
                      variant="secondary"
                      onPress={() => router.push({ pathname: '/treatments/log', params: { crop: alert.crop } })}
                    />
                  )}
                </Card>
              </Stagger>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
