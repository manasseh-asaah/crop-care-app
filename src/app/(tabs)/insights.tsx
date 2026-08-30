import { useScrollToTop } from '@react-navigation/native';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, Droplets, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRefresh } from '@/core/hooks/useRefresh';
import { useTheme } from '@/core/theme/useTheme';
import type { Scan } from '@/core/types';
import { Card, CropIcon, EmptyState, ListGroup, ListRow, Pill, Segmented, Stagger, Text } from '@/core/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { useWeather } from '@/features/enrichment/useWeather';
import { CropHealthBars } from '@/features/insights/CropHealthBars';
import { HealthTrendChart } from '@/features/insights/HealthTrendChart';
import { computeInsights, deriveActions } from '@/features/insights/stats';
import { TabScreenHeader } from '@/features/navigation/TabScreenHeader';
import { listScans } from '@/lib/db';

const PERIOD_DAYS = [7, 30, 90];

export default function Insights() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const periods = tx('insights.periods', { returnObjects: true }) as string[];
  const [period, setPeriod] = useState(0);
  const [scans, setScans] = useState<Scan[]>([]);
  const weather = useWeather();
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';

  const load = useCallback(async () => setScans(await listScans(owner)), [owner]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const { refreshing, onRefresh } = useRefresh(
    useCallback(async () => {
      await Promise.all([weather.refetch(), load()]);
    }, [weather, load]),
  );

  const data = useMemo(() => computeInsights(scans, PERIOD_DAYS[period]), [scans, period]);
  const highHumidity = (weather.data?.humidity ?? 0) >= 80;
  const actions = useMemo(() => deriveActions(data, highHumidity), [data, highHumidity]);
  // The plot runs edge to edge inside its card, so it is only the screen
  // gutters that come off.
  const chartWidth = width - t.spacing.gutter * 2;

  function delta(value: number, goodWhenNegative = false) {
    const good = goodWhenNegative ? value <= 0 : value >= 0;
    const Icon = value >= 0 ? TrendingUp : TrendingDown;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
        <Icon size={14} color={good ? c.successFg : c.dangerFg} />
        <Text variant="caption" color={good ? c.successFg : c.dangerFg} tabular>
          {value >= 0 ? '+' : ''}
          {value}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <TabScreenHeader title={tx('insights.title')} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingTop: t.spacing.lg,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.lg,
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} />
        }
      >
        <Segmented
          value={period}
          onChange={setPeriod}
          options={periods.map((p, i) => ({ value: i, label: p }))}
        />

        {data.total === 0 ? (
          <EmptyState body={tx('insights.empty')} expression="sleepy" />
        ) : (
          <>
            {/* One number and its history are one thing, not two cards: the
                score answers "how am I doing", the shape under it answers
                "and which way is it going". */}
            <Stagger delay={0}>
              <Card style={{ paddingHorizontal: 0, paddingBottom: t.spacing.md, gap: t.spacing.sm }}>
                <View style={{ paddingHorizontal: t.spacing.lg, gap: t.spacing.xs }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text variant="label" tone="muted">
                      {tx('insights.healthScore')}
                    </Text>
                    {data.healthScoreDelta != null && delta(data.healthScoreDelta)}
                  </View>
                  {/* The one display-size number in the app: this is the figure
                      the whole screen exists to answer. */}
                  <Text variant="display">{data.healthScore != null ? `${data.healthScore}%` : '—'}</Text>
                </View>
                <HealthTrendChart series={data.series} width={chartWidth} />
              </Card>
            </Stagger>

            <Stagger delay={90}>
              <View style={{ flexDirection: 'row', gap: t.spacing.md }}>
                <Card style={{ flex: 1 }}>
                  {data.healthyDelta != null && delta(data.healthyDelta)}
                  <Text variant="title" style={{ marginTop: t.spacing.xs }}>
                    {data.healthyCount}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {tx('insights.healthyCrops')}
                  </Text>
                </Card>
                <Card style={{ flex: 1 }}>
                  {data.atRiskDelta != null && delta(data.atRiskDelta, true)}
                  <Text variant="title" style={{ marginTop: t.spacing.xs }}>
                    {data.atRiskCount}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {tx('insights.atRisk')}
                  </Text>
                </Card>
              </View>
            </Stagger>

            {data.byCrop.length > 0 && (
              <Card style={{ gap: t.spacing.lg }}>
                <Text variant="heading">{tx('insights.byCrop')}</Text>
                <CropHealthBars rows={data.byCrop} />
              </Card>
            )}

            <Stagger delay={250}>
              <View style={{ gap: t.spacing.md }}>
                <Text variant="heading">{tx('insights.diseaseTrends')}</Text>
                {data.trends.length === 0 ? (
                  <Card>
                    <Text variant="label" tone="muted" center>
                      {tx('insights.noDisease')}
                    </Text>
                  </Card>
                ) : (
                  <ListGroup>
                    {data.trends.map((row) => (
                      <ListRow
                        key={row.key}
                        leading={<CropIcon crop={row.crop} size={40} />}
                        label={tx(row.nameKey, { defaultValue: row.name })}
                        subtitle={tx('insights.cases', { count: row.cases })}
                        chevron={false}
                        trailing={
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
                            {row.delta !== 0 && delta(row.delta, true)}
                            <Pill label={tx(`severity.${row.severity}`)} tone={row.severity} />
                          </View>
                        }
                      />
                    ))}
                  </ListGroup>
                )}
              </View>
            </Stagger>

            {actions.length > 0 && (
              <View style={{ gap: t.spacing.md }}>
                <Text variant="heading">{tx('insights.recommendedActions')}</Text>
                <ListGroup>
                  {actions.map((a) => {
                    const humidity = a.type === 'humidity';
                    const title = humidity
                      ? tx('insights.actions.humidityTitle')
                      : tx(`insights.actions.${a.type}Title`, { crop: tx(a.cropKey, { defaultValue: a.crop }) });
                    const body = humidity
                      ? tx('insights.actions.humidityBody')
                      : tx(`insights.actions.${a.type}Body`, {
                          name: tx(a.nameKey, { defaultValue: a.name }),
                          count: a.cases,
                        });
                    return (
                      <ListRow
                        key={title}
                        leading={
                          humidity ? (
                            <Droplets size={20} color={c.infoFg} />
                          ) : (
                            <AlertTriangle size={20} color={c.warningFg} />
                          )
                        }
                        label={title}
                        subtitle={body}
                        chevron={false}
                      />
                    );
                  })}
                </ListGroup>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
