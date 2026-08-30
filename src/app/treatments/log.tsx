import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Info } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import type { Treatment } from '@/core/types';
import { Button, Card, Chip, StackHeader, Text, TextField } from '@/core/ui';
import { insertTreatment, newId, recentProducts } from '@/lib/db';

const CROPS = ['cocoa', 'maize', 'cassava', 'tomato', 'cashew'];
const DAY_MS = 86400000;
// Logging is expected soon after spraying, so a short stepper beats a date picker.
const MAX_DAYS_AGO = 14;

function digitsOnly(s: string): string {
  return s.replace(/[^0-9]/g, '');
}

export default function LogTreatment() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const params = useLocalSearchParams<{ crop?: string; scanId?: string }>();

  const [crop, setCrop] = useState(params.crop?.toLowerCase() ?? 'cocoa');
  const [product, setProduct] = useState('');
  const [phi, setPhi] = useState('');
  const [rei, setRei] = useState('');
  const [note, setNote] = useState('');
  const [daysAgo, setDaysAgo] = useState(0);
  const [recent, setRecent] = useState<Treatment[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    recentProducts().then((r) => {
      if (active) setRecent(r);
    });
    return () => {
      active = false;
    };
  }, []);

  // Reusing a product carries its label periods over, so they only get typed once.
  function reuse(prev: Treatment) {
    setProduct(prev.product);
    if (prev.preHarvestDays != null) setPhi(String(prev.preHarvestDays));
    if (prev.reEntryHours != null) setRei(String(prev.reEntryHours));
  }

  async function save() {
    const name = product.trim();
    if (!name || busy) return;
    setBusy(true);
    try {
      const now = new Date();
      await insertTreatment({
        id: newId(),
        createdAt: now.toISOString(),
        appliedAt: new Date(now.getTime() - daysAgo * DAY_MS).toISOString(),
        crop,
        product: name,
        preHarvestDays: phi ? Number(phi) : undefined,
        reEntryHours: rei ? Number(rei) : undefined,
        note: note.trim() || undefined,
        scanId: params.scanId,
        synced: false,
      });
      router.back();
    } finally {
      setBusy(false);
    }
  }

  const canSave = product.trim().length > 0 && !busy;

  function dayLabel(d: number) {
    if (d === 0) return tx('treatments.today');
    if (d === 1) return tx('treatments.yesterday');
    return tx('treatments.daysAgo', { count: d });
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StackHeader title={tx('treatments.logTitle')} onBack={() => router.back()} backLabel={tx('a11y.goBack')} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingTop: t.spacing.sm,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.xl,
        }}
      >
        <View style={{ gap: t.spacing.sm }}>
          <Text variant="label" tone="muted">
            {tx('treatments.crop')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.spacing.sm }}>
            {CROPS.map((cr) => (
              <Chip key={cr} label={tx(`crops.${cr}`)} selected={crop === cr} onPress={() => setCrop(cr)} />
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: t.spacing.md }}>
          <TextField
            label={tx('treatments.product')}
            placeholder={tx('treatments.productPlaceholder')}
            value={product}
            onChangeText={setProduct}
            autoCapitalize="words"
            editable={!busy}
          />
          {recent.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.spacing.sm }}>
              {recent.map((r) => (
                <Chip key={r.id} label={r.product} onPress={() => reuse(r)} />
              ))}
            </ScrollView>
          )}
        </View>

        <View style={{ gap: t.spacing.sm }}>
          <Text variant="label" tone="muted">
            {tx('treatments.whenApplied')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.spacing.sm }}>
            {Array.from({ length: MAX_DAYS_AGO + 1 }, (_, i) => i).map((d) => (
              <Chip key={d} label={dayLabel(d)} selected={daysAgo === d} onPress={() => setDaysAgo(d)} />
            ))}
          </ScrollView>
        </View>

        {/* The app never supplies these numbers. They come off the label. */}
        <Card tone="info">
          <View style={{ flexDirection: 'row', gap: t.spacing.md }}>
            <Info size={18} color={c.infoFg} />
            <Text variant="caption" color={c.infoFg} style={{ flex: 1 }}>
              {tx('treatments.labelHint')}
            </Text>
          </View>
        </Card>

        <View style={{ flexDirection: 'row', gap: t.spacing.md }}>
          <View style={{ flex: 1 }}>
            <TextField
              label={tx('treatments.preHarvest')}
              placeholder={tx('treatments.days')}
              value={phi}
              onChangeText={(v) => setPhi(digitsOnly(v))}
              keyboardType="number-pad"
              maxLength={3}
              editable={!busy}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label={tx('treatments.reEntry')}
              placeholder={tx('treatments.hours')}
              value={rei}
              onChangeText={(v) => setRei(digitsOnly(v))}
              keyboardType="number-pad"
              maxLength={3}
              editable={!busy}
            />
          </View>
        </View>

        <TextField
          label={tx('treatments.note')}
          placeholder={tx('treatments.notePlaceholder')}
          value={note}
          onChangeText={setNote}
          multiline
          editable={!busy}
        />

        <Button title={tx('treatments.save')} size="lg" onPress={save} disabled={!canSave} loading={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
