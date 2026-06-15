import { useState } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/core/theme/useTheme';
import { Button } from '@/core/ui/Button';
import { Screen } from '@/core/ui/Screen';
import { Text } from '@/core/ui/Text';
import type { DiagnosisResult } from '@/core/types';
import { DiagnosisCard } from '@/features/diagnosis/DiagnosisCard';
import { getServices } from '@/services/registry';

export default function HomeScreen() {
  const t = useTheme();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);

  async function onScan() {
    setLoading(true);
    setResult(null);
    try {
      setResult(await getServices().diagnosis.diagnose({ uri: 'demo' }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <View style={{ alignItems: 'center', gap: t.spacing.md, marginTop: t.spacing.md }}>
        {/* Mascot placeholder — swap for the Flora asset */}
        <View
          style={{
            width: 104,
            height: 104,
            borderRadius: 52,
            backgroundColor: t.colors.surfaceAlt,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: t.colors.primary,
          }}
        >
          <Text style={{ fontSize: 52 }}>🌿</Text>
        </View>
        <Text variant="display" center>
          Crop Care
        </Text>
        <Text variant="body" muted center>
          Spot crop disease in seconds — even offline.
        </Text>
      </View>

      <Button title={loading ? 'Analyzing…' : 'Scan a leaf'} onPress={onScan} loading={loading} fullWidth />

      {result && <DiagnosisCard result={result} />}

      {!result && !loading && (
        <View style={{ gap: t.spacing.md, marginTop: t.spacing.xs }}>
          <Step n={1} title="Point your camera at a sick leaf" />
          <Step n={2} title="Get an instant diagnosis" />
          <Step n={3} title="Follow a simple care plan" />
        </View>
      )}
    </Screen>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: t.colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text variant="label" color={t.colors.primary}>
          {n}
        </Text>
      </View>
      <Text variant="body">{title}</Text>
    </View>
  );
}
