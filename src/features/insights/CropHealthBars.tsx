// Where to walk this morning: the share of each crop's scans that found a
// problem, worst first.
//
// One chromatic fill on a track that is a lighter step of the same colour, for
// the same reason the trend chart uses one hue — healthy-green against
// diseased-red is unreadable for roughly one man in twelve. The count sits
// beside every bar, so an empty track reads as "nothing found" rather than as
// missing data, and the glyph gives a farmer who reads little something to
// recognise the row by.

import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/core/theme/useTheme';
import { CropIcon, Text } from '@/core/ui';
import type { CropRow } from '@/features/insights/stats';

const TRACK_H = 12;

export function CropHealthBars({ rows }: { rows: CropRow[] }) {
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

  return (
    <View style={{ gap: t.spacing.lg }}>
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
            style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}
          >
            <CropIcon crop={r.crop} size={40} />

            <View style={{ flex: 1, gap: t.spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: t.spacing.sm }}>
                <Text variant="label" numberOfLines={1} style={{ flex: 1 }}>
                  {label}
                </Text>
                <Text variant="caption" tone="muted" tabular>
                  {tx('insights.cropFound', { diseased: r.diseased, assessed: r.assessed })}
                </Text>
              </View>

              {/* The track is a lighter step of the fill's own colour, so the
                  whole bar reads as one scale rather than a fill sitting on
                  unrelated grey. */}
              <View
                style={{
                  height: TRACK_H,
                  borderRadius: t.radius.control,
                  backgroundColor: clean ? c.successBg : c.dangerBg,
                  overflow: 'hidden',
                }}
              >
                {!clean && (
                  <View
                    style={{
                      // Square where it grows from, rounded at the data end: the
                      // bar reads as a measurement off the axis, not a pill.
                      width: `${Math.max(4, r.share)}%`,
                      height: TRACK_H,
                      borderTopRightRadius: t.radius.control,
                      borderBottomRightRadius: t.radius.control,
                      backgroundColor: c.danger,
                    }}
                  />
                )}
              </View>
            </View>

            <View style={{ width: 46, alignItems: 'flex-end' }}>
              <Text variant="label" color={clean ? c.successFg : c.dangerFg} tabular>
                {clean ? tx('insights.cropClean') : `${r.share}%`}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
