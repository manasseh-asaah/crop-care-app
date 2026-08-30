// Where to walk this morning: the share of each crop's scans that found a
// problem, worst first.
//
// One chromatic fill on a neutral track — the same reason the trend chart uses
// one hue. The count beside every bar carries the value in words as well as
// length, so an empty bar reads as "nothing found" rather than "no data".

import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/core/theme/useTheme';
import { Text } from '@/core/ui';
import type { CropRow } from '@/features/insights/stats';

const TRACK_H = 10;

export function CropHealthBars({ rows }: { rows: CropRow[] }) {
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

  return (
    <View style={{ gap: t.spacing.md }}>
      {rows.map((r) => {
        const label = tx(r.cropKey, { defaultValue: r.crop });
        const clean = r.diseased === 0;
        return (
          <View
            key={r.crop}
            accessible
            accessibilityLabel={tx('insights.a11yCrop', {
              crop: label,
              diseased: r.diseased,
              assessed: r.assessed,
            })}
            style={{ gap: t.spacing.xs }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing.sm }}>
              <Text variant="label" numberOfLines={1} style={{ flex: 1 }}>
                {label}
              </Text>
              <Text variant="caption" tone="muted" tabular>
                {tx('insights.cropFound', { diseased: r.diseased, assessed: r.assessed })}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
              <View
                style={{
                  flex: 1,
                  height: TRACK_H,
                  borderRadius: t.radius.pill,
                  backgroundColor: c.surfaceAlt,
                  overflow: 'hidden',
                }}
              >
                {!clean && (
                  <View
                    style={{
                      // A single diseased scan still has to be visible, so the
                      // fill never rounds below a readable stub.
                      width: `${Math.max(6, r.share)}%`,
                      height: TRACK_H,
                      borderRadius: t.radius.pill,
                      backgroundColor: c.danger,
                    }}
                  />
                )}
              </View>
              <View style={{ width: 44, alignItems: 'flex-end' }}>
                <Text variant="caption" color={clean ? c.successFg : c.dangerFg} tabular>
                  {clean ? tx('insights.cropClean') : `${r.share}%`}
                </Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}
