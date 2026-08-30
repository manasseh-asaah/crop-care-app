// Farm health over time: one series, one hue, no legend — the title names it.
//
// Why a single hue rather than healthy-green against diseased-red: that pair
// separates by ΔE 5 under deuteranopia, well under the ΔE 8 needed to tell two
// marks apart, so roughly one man in twelve would read the chart as one colour.
// Health is a share, so it plots as a share and colour carries nothing.
//
// Under the curve is a band of how many leaves were actually looked at in each
// period. It is the same farm's data in a separate band, not a second scale on
// the same axis — and it answers the question the score alone cannot: whether
// 100% came from twenty scans or from one lucky leaf.

import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/core/theme/useTheme';
import { Text } from '@/core/ui';
import { closedPath, smoothPath, type Pt } from '@/features/insights/smoothPath';
import type { SeriesPoint } from '@/features/insights/stats';

const PLOT_H = 116;
const BAND_H = 26;
const BAND_GAP = 10;
const PAD_TOP = 14;
// Room for the endpoint's halo and for half a volume column at either end,
// so the first and last marks are not sliced off by the edge of the plot.
const PAD_X = 12;
const HEIGHT = PAD_TOP + PLOT_H + BAND_GAP + BAND_H;
const BASELINE = PAD_TOP + PLOT_H;

interface Props {
  series: SeriesPoint[];
  /** Rendered width. The screen knows its gutters; the chart does not. */
  width: number;
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export function HealthTrendChart({ series, width }: Props) {
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

  // Buckets keep their real position on the axis even when they scored nothing,
  // so a fortnight's silence looks like a gap rather than a steady week.
  const plotW = Math.max(0, width - PAD_X * 2);
  const step = series.length > 1 ? plotW / (series.length - 1) : 0;
  const xAt = (i: number) => PAD_X + i * step;
  const scored: (SeriesPoint & Pt)[] = series
    .map((p, i) => ({ ...p, x: xAt(i), y: PAD_TOP + PLOT_H * (1 - (p.score ?? 0) / 100) }))
    .filter((p) => p.score != null);

  const assessed = series.reduce((n, p) => n + p.assessed, 0);

  if (scored.length === 0) {
    return (
      <Text
        variant="label"
        tone="muted"
        center
        style={{ paddingVertical: t.spacing.xl, paddingHorizontal: t.spacing.lg }}
      >
        {tx('insights.notEnoughData')}
      </Text>
    );
  }

  const last = scored[scored.length - 1];
  const line = smoothPath(scored);
  const area = closedPath(scored, BASELINE);

  // Columns are read against the busiest period, so the shape shows effort
  // rather than an absolute count nobody has a reference for.
  const busiest = Math.max(...series.map((p) => p.assessed), 1);
  const colW = Math.max(3, Math.min(14, step * 0.42));

  const summary = tx('insights.a11yTrend', {
    count: assessed,
    score: last.score,
    from: shortDate(series[0].startsAt),
  });

  return (
    <View accessible accessibilityLabel={summary}>
      <Svg width={width} height={HEIGHT}>
        <Defs>
          {/* A wash that fades out before the baseline, so the curve carries the
              weight and the fill only gives it a body. */}
          <LinearGradient id="healthFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.primary} stopOpacity={0.26} />
            <Stop offset="1" stopColor={c.primary} stopOpacity={0.02} />
          </LinearGradient>
        </Defs>

        {/* One recessive anchor at the halfway mark: enough to read height
            against, without ruling the chart into a grid. */}
        <Line
          x1={0}
          y1={PAD_TOP + PLOT_H / 2}
          x2={width}
          y2={PAD_TOP + PLOT_H / 2}
          stroke={c.border}
          strokeWidth={1}
        />
        <Line x1={0} y1={BASELINE} x2={width} y2={BASELINE} stroke={c.border} strokeWidth={1} />

        {area && <Path d={area} fill="url(#healthFade)" />}
        <Path d={line} stroke={c.primary} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />

        {/* Every reading is a dot; the latest one is the reading that matters,
            so it gets a halo and a bigger mark. */}
        {scored.slice(0, -1).map((p) => (
          <Circle key={p.startsAt} cx={p.x} cy={p.y} r={4} fill={c.primary} stroke={c.surface} strokeWidth={2} />
        ))}
        <Circle cx={last.x} cy={last.y} r={11} fill={c.primary} opacity={0.16} />
        <Circle cx={last.x} cy={last.y} r={5.5} fill={c.primary} stroke={c.surface} strokeWidth={2} />

        {/* How much was looked at, period by period. */}
        {series.map((p, i) => {
          const h = p.assessed === 0 ? 0 : Math.max(3, (p.assessed / busiest) * BAND_H);
          if (h === 0) return null;
          return (
            <Rect
              key={p.startsAt}
              x={xAt(i) - colW / 2}
              y={BASELINE + BAND_GAP + (BAND_H - h)}
              width={colW}
              height={h}
              rx={2}
              fill={c.primary}
              opacity={0.22}
            />
          );
        })}
      </Svg>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: t.spacing.lg,
          paddingTop: t.spacing.xs,
        }}
      >
        <Text variant="caption" tone="faint">
          {shortDate(series[0].startsAt)}
        </Text>
        <Text variant="caption" tone="muted">
          {tx('insights.trendFrom', { count: assessed })}
        </Text>
        <Text variant="caption" tone="faint">
          {shortDate(series[series.length - 1].startsAt)}
        </Text>
      </View>
    </View>
  );
}
