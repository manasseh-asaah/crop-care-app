import { View } from 'react-native';

import type { DiagnosisResult, DiagnosisStatus } from '../../core/types';
import { useTheme, type Theme } from '../../core/theme/useTheme';
import { Card } from '../../core/ui/Card';
import { Text } from '../../core/ui/Text';

function statusMeta(status: DiagnosisStatus, t: Theme) {
  switch (status) {
    case 'ok':
      return { color: t.colors.success, label: 'Diagnosis' };
    case 'uncertain':
      return { color: t.colors.warning, label: 'Not sure' };
    case 'rejected':
      return { color: t.colors.danger, label: 'Not a supported crop' };
    default:
      return { color: t.colors.danger, label: 'Error' };
  }
}

function pretty(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
}

export function DiagnosisCard({ result }: { result: DiagnosisResult }) {
  const t = useTheme();
  const meta = statusMeta(result.status, t);
  const top = result.detections[0];
  const pct = top ? Math.round(top.confidence * 100) : 0;

  return (
    <Card style={{ gap: t.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: meta.color }} />
        <Text variant="caption" color={meta.color}>{meta.label.toUpperCase()}</Text>
      </View>

      {top ? (
        <>
          <Text variant="title">{pretty(top.disease)}</Text>
          <Text variant="body" muted>
            {pretty(top.crop)} · {pct}% confidence
          </Text>
          <View
            style={{
              height: 8,
              borderRadius: 4,
              backgroundColor: t.colors.surfaceAlt,
              overflow: 'hidden',
              marginTop: t.spacing.xs,
            }}
          >
            <View style={{ height: 8, borderRadius: 4, width: `${pct}%`, backgroundColor: meta.color }} />
          </View>
        </>
      ) : (
        <Text variant="body" muted>
          {result.reason ?? 'No detection.'}
        </Text>
      )}
    </Card>
  );
}
