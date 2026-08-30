import { useScrollToTop } from '@react-navigation/native';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, Cloud, Droplets, ShieldAlert, Wind } from 'lucide-react-native';
import { type ReactNode, useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { useRefresh } from '@/core/hooks/useRefresh';
import { severityColors } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';
import type { Scan, Treatment } from '@/core/types';
import {
  Card,
  Chip,
  FloraMascot,
  ListGroup,
  ListRow,
  Pill,
  PressableScale,
  ScanIcon,
  ScanThumb,
  Skeleton,
  Stagger,
  Text,
} from '@/core/ui';
import { RISK_SEVERITY, unhandledRisks, useFarmAlerts } from '@/features/alerts/useFarmAlerts';
import { useAuth } from '@/features/auth/AuthProvider';
import { displayName } from '@/features/auth/displayName';
import { summarize } from '@/features/diagnosis/content';
import { useWeather } from '@/features/enrichment/useWeather';
import { TabScreenHeader } from '@/features/navigation/TabScreenHeader';
import { waitingCrops } from '@/features/treatments/safety';
import { listScans, listTreatments } from '@/lib/db';

const CROPS = ['all', 'cashew', 'cassava', 'maize', 'tomato', 'cocoa'];

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function greetingKey() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

export default function Home() {
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const tips = tx('home.tips', { returnObjects: true }) as string[];
  const [crop, setCrop] = useState('all');
  const [tip, setTip] = useState(0);
  const [scans, setScans] = useState<Scan[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const weather = useWeather();
  const alerts = useFarmAlerts();
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';

  const load = useCallback(async () => {
    const [s, r] = await Promise.all([listScans(owner), listTreatments(owner)]);
    setScans(s);
    setTreatments(r);
  }, [owner]);

  useFocusEffect(
    useCallback(() => {
      load();
      // The tip moves when the farmer comes back to this screen, not on a
      // timer: text that rewrites itself while it is being read is unreadable,
      // and doubly so in a second language.
      setTip((p) => (p + 1) % Math.max(1, tips.length));
    }, [load, tips.length]),
  );

  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const { refreshing, onRefresh } = useRefresh(
    useCallback(async () => {
      // Weather and the risk alerts derived from it are the only things here
      // that go out of date on their own.
      await Promise.all([weather.refetch(), alerts.refetch(), load()]);
    }, [weather, alerts, load]),
  );

  const w = weather.data;
  const temp = w?.temperatureC != null ? `${w.temperatureC}°C` : '—';
  const conditionLine = w?.conditionKey
    ? `${tx(`weather.conditions.${w.conditionKey}`)}${w.feelsLikeC != null ? ` · ${tx('weather.feelsLike', { temp: w.feelsLikeC })}` : ''}`
    : tx('weather.conditions.unknown');
  const humidityLabel = w?.humidity != null ? `${w.humidity}%` : '—';
  const windLabel = w?.windKph != null ? `${w.windKph}km/h` : '—';
  const highHumidity = (w?.humidity ?? 0) >= 80;

  const items = scans.map((s) => ({ scan: s, sum: summarize(s) }));
  const recent = (crop === 'all' ? items : items.filter((x) => x.sum.crop.toLowerCase() === crop)).slice(0, 4);
  const waiting = waitingCrops(treatments);
  const risks = unhandledRisks(alerts.data);

  const greetingText = tx(`home.greeting.${greetingKey()}`);
  const name = displayName(session.email);
  const topRisk = risks[0];
  const riskSeverity = topRisk ? RISK_SEVERITY[topRisk.riskLevel] : 'moderate';
  const riskFg = severityColors(riskSeverity, c).fg;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: t.spacing.xl }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} />
        }
      >
        <TabScreenHeader eyebrow={name ? greetingText : undefined} title={name ?? greetingText} />

        <View style={{ paddingHorizontal: t.spacing.gutter, paddingTop: t.spacing.lg, gap: t.spacing.lg }}>
          {/* Forecasting outranks everything else here: it is the one thing on
              the screen that is time-critical, and it only exists when real. */}
          {topRisk && (
            <Stagger delay={0}>
              <Card
                tone={riskSeverity === 'high' ? 'danger' : 'warning'}
                onPress={() => router.push('/alerts')}
                accessibilityLabel={tx('alerts.homeTitle')}
                style={{ gap: t.spacing.md }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
                  <AlertTriangle size={20} color={riskFg} />
                  <Text variant="heading" color={riskFg} style={{ flex: 1 }}>
                    {tx('alerts.homeTitle')}
                  </Text>
                </View>
                {risks.slice(0, 2).map((r) => (
                  <View key={r.id} style={{ gap: t.spacing.xs }}>
                    <Text variant="label" numberOfLines={1}>
                      {tx(`crops.${r.crop}`)} — {tx(`diseaseNames.${r.disease}`)}
                    </Text>
                    <Text variant="caption" tone="muted" numberOfLines={2}>
                      {tx(`alerts.rules.${r.messageKey}`)}
                    </Text>
                  </View>
                ))}
                {risks.length > 2 && (
                  <Text variant="caption" color={riskFg}>
                    {tx('alerts.homeMore', { count: risks.length - 2 })}
                  </Text>
                )}
              </Card>
            </Stagger>
          )}

          {/* Only shown while something is actually inside its interval, so it
              never becomes furniture the farmer stops reading. */}
          {waiting.length > 0 && (
            <Stagger delay={90}>
              <Card
                tone="warning"
                onPress={() => router.push('/sprays')}
                accessibilityLabel={tx('treatments.harvestSafety')}
                style={{ gap: t.spacing.sm }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
                  <ShieldAlert size={20} color={c.warningFg} />
                  <Text variant="heading" color={c.warningFg} style={{ flex: 1 }}>
                    {tx('treatments.harvestSafety')}
                  </Text>
                </View>
                {waiting.slice(0, 3).map((s) => (
                  <Text key={s.crop} variant="caption" color={c.warningFg}>
                    {tx(`crops.${s.crop}`, { defaultValue: s.crop })} ·{' '}
                    {tx('treatments.waitDays', { count: s.daysToHarvest })}
                  </Text>
                ))}
              </Card>
            </Stagger>
          )}

          <Stagger delay={180}>
            <Card onPress={() => router.push('/scan')} accessibilityLabel={tx('home.scanLeaf')}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.lg }}>
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: t.radius.pill,
                    backgroundColor: c.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ScanIcon size={26} color={c.onPrimary} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="heading" numberOfLines={2}>
                    {tx('home.scanLeaf')}
                  </Text>
                  <Text variant="caption" tone="muted" numberOfLines={2}>
                    {tx('home.diagnoseSeconds')}
                  </Text>
                </View>
              </View>
            </Card>
          </Stagger>

          {weather.isPending ? (
            <Skeleton height={76} radius={t.radius.card} />
          ) : (
            <Card style={{ gap: t.spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, flex: 1 }}>
                  <Cloud size={26} color={c.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text variant="heading" tabular>
                      {temp}
                    </Text>
                    <Text variant="caption" tone="muted" numberOfLines={1}>
                      {conditionLine}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: t.spacing.lg }}>
                  <WeatherStat icon={<Droplets size={16} color={c.textMuted} />} value={humidityLabel} />
                  <WeatherStat icon={<Wind size={16} color={c.textMuted} />} value={windLabel} />
                </View>
              </View>
              {highHumidity && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
                  <AlertTriangle size={16} color={c.warningFg} />
                  <Text variant="caption" color={c.warningFg} style={{ flex: 1 }}>
                    {tx('weather.risk')}
                  </Text>
                </View>
              )}
            </Card>
          )}

          <Card tone="alt">
            <View style={{ flexDirection: 'row', gap: t.spacing.md, alignItems: 'center' }}>
              <FloraMascot size={56} expression="happy" />
              <View style={{ flex: 1, gap: t.spacing.xs }}>
                <Text variant="caption" tone="primary">
                  {tx('home.floraTip')}
                </Text>
                <Text variant="label" tone="muted">
                  {tips[tip]}
                </Text>
              </View>
            </View>
          </Card>

          <View style={{ gap: t.spacing.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="heading">{tx('home.recentDetections')}</Text>
              <PressableScale onPress={() => router.push('/history')} accessibilityLabel={tx('common.seeAll')} hitSlop={12}>
                <Text variant="label" tone="primary">
                  {tx('common.seeAll')}
                </Text>
              </PressableScale>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: t.spacing.sm, paddingBottom: t.spacing.xs }}
            >
              {CROPS.map((cr) => (
                <Chip key={cr} label={tx(`crops.${cr}`)} selected={crop === cr} onPress={() => setCrop(cr)} />
              ))}
            </ScrollView>

            {recent.length === 0 ? (
              <Card>
                <Text variant="label" tone="muted" center>
                  {tx(crop === 'all' ? 'home.recentEmpty' : 'home.recentEmptyCrop')}
                </Text>
              </Card>
            ) : (
              <ListGroup>
                {recent.map(({ scan, sum }) => (
                  <ListRow
                    key={scan.id}
                    leading={<ScanThumb uri={scan.imageUri} crop={sum.crop} size={44} />}
                    label={tx(sum.nameKey, { defaultValue: sum.name })}
                    subtitle={
                      sum.identified
                        ? `${tx(sum.cropKey, { defaultValue: sum.crop })} · ${timeLabel(scan.createdAt)}`
                        : timeLabel(scan.createdAt)
                    }
                    trailing={
                      sum.identified ? (
                        <Pill label={tx(`severity.${sum.severity}`)} tone={sum.severity} />
                      ) : undefined
                    }
                    onPress={() => router.push(`/disease/${scan.id}`)}
                  />
                ))}
              </ListGroup>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );

  function WeatherStat({ icon, value }: { icon: ReactNode; value: string }) {
    return (
      <View style={{ alignItems: 'center', gap: t.spacing.xs }}>
        {icon}
        <Text variant="caption" tone="muted" tabular>
          {value}
        </Text>
      </View>
    );
  }
}
