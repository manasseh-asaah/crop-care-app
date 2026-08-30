// Farm health over time: one series, one hue, no legend — the title names it.
//
// Why a single hue rather than healthy-green against diseased-red: that pair
// separates by ΔE 5 under deuteranopia, well under the ΔE 8 needed to tell two
// marks apart, so roughly one man in twelve would read the chart as one colour.
// Health is a share, so it plots as a share and colour carries nothing.

import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { useTheme } from '@/core/theme/useTheme';
import { Text } from '@/core/ui';
import type { SeriesPoint } from '@/features/insights/stats';

const HEIGHT = 132;
const PAD_TOP = 12;
const PAD_BOTTOM = 10;
const DOT = 4.5;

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

  const plotH = HEIGHT - PAD_TOP - PAD_BOTTOM;
  // Buckets keep their real position on the axis even when they scored nothing,
  // so a fortnight's silence looks like a gap rather than a steady week.
  const step = series.length > 1 ? width / (series.length - 1) : 0;
  const points = series
    .map((p, i) => ({ ...p, x: i * step, y: PAD_TOP + plotH * (1 - (p.score ?? 0) / 100) }))
    .filter((p) => p.score != null);

  const scored = series.filter((p) => p.score != null);
  const assessed = series.reduce((n, p) => n + p.assessed, 0);

  if (scored.length === 0) {
    return (
      <Text variant="label" tone="muted" center style={{ paddingVertical: t.spacing.xl }}>
        {tx('insights.notEnoughData')}
      </Text>
    );
  }

  const last = points[points.length - 1];
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area =
    points.length > 1
      ? `${line} L${last.x.toFixed(1)},${HEIGHT - PAD_BOTTOM} L${points[0].x.toFixed(1)},${HEIGHT - PAD_BOTTOM} Z`
      : null;

  const summary = tx('insights.a11yTrend', {
    count: assessed,
    score: last.score,
    from: shortDate(series[0].startsAt),
  });

  return (
    <View accessible accessibilityLabel={summary}>
      <Svg width={width} height={HEIGHT}>
        {/* Recessive scale anchors: the top is a perfect score, the base is zero. */}
        <Line x1={0} y1={PAD_TOP} x2={width} y2={PAD_TOP} stroke={c.border} strokeWidth={1} />
        <Line x1={0} y1={HEIGHT - PAD_BOTTOM} x2={width} y2={HEIGHT - PAD_BOTTOM} stroke={c.border} strokeWidth={1} />

        {area && <Path d={area} fill={c.primary} opacity={0.12} />}
        {points.length > 1 && (
          <Path d={line} stroke={c.primary} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {points.map((p) => (
          <Circle
            key={p.startsAt}
            cx={p.x}
            cy={p.y}
            r={DOT}
            fill={c.primary}
            // A ring in the card's own colour keeps touching marks apart.
            stroke={c.surface}
            strokeWidth={2}
          />
        ))}
      </Svg>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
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
