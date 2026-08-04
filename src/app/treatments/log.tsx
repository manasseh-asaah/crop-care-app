import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Info, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import type { Treatment } from '@/core/types';
import { PressableScale } from '@/core/ui/PressableScale';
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

  const field = {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    color: c.text,
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
  } as const;

  const label = { color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 14, marginBottom: 8 } as const;
  const canSave = product.trim().length > 0 && !busy;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 28 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 24 }}>{tx('treatments.logTitle')}</Text>
          <PressableScale onPress={() => router.back()} accessibilityLabel={tx('a11y.goBack')} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
            <X size={20} color={c.text} />
          </PressableScale>
        </View>

        <View style={{ gap: 22 }}>
          <View>
            <Text style={label}>{tx('treatments.crop')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {CROPS.map((cr) => (
                <Pressable key={cr} onPress={() => setCrop(cr)} accessibilityRole="button" accessibilityState={{ selected: crop === cr }}>
                  <View style={{ paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: crop === cr ? c.primary : c.surface, borderWidth: 1, borderColor: crop === cr ? c.primary : c.border }}>
                    <Text style={{ color: crop === cr ? c.onPrimary : c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 13 }}>{tx(`crops.${cr}`)}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <View>
            <Text style={label}>{tx('treatments.product')}</Text>
            <TextInput
              style={field}
              placeholder={tx('treatments.productPlaceholder')}
              placeholderTextColor={c.textFaint}
              value={product}
              onChangeText={setProduct}
              autoCapitalize="words"
              editable={!busy}
            />
            {recent.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 10 }}>
                {recent.map((r) => (
                  <Pressable key={r.id} onPress={() => reuse(r)} accessibilityRole="button">
                    <View style={{ paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: c.surfaceAlt, borderWidth: 1, borderColor: c.border }}>
                      <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 12 }}>{r.product}</Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>

          <View>
            <Text style={label}>{tx('treatments.whenApplied')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {Array.from({ length: MAX_DAYS_AGO + 1 }, (_, i) => i).map((d) => (
                <Pressable key={d} onPress={() => setDaysAgo(d)} accessibilityRole="button" accessibilityState={{ selected: daysAgo === d }}>
                  <View style={{ paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: daysAgo === d ? c.primary : c.surface, borderWidth: 1, borderColor: daysAgo === d ? c.primary : c.border }}>
                    <Text style={{ color: daysAgo === d ? c.onPrimary : c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 13 }}>
                      {d === 0 ? tx('treatments.today') : d === 1 ? tx('treatments.yesterday') : tx('treatments.daysAgo', { count: d })}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* The app never supplies these numbers. They come off the label. */}
          <View style={{ backgroundColor: c.infoBg, borderRadius: 12, padding: 12, flexDirection: 'row', gap: 10 }}>
            <Info size={18} color={c.info} />
            <Text style={{ flex: 1, color: c.infoFg, fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 }}>
              {tx('treatments.labelHint')}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={label}>{tx('treatments.preHarvest')}</Text>
              <TextInput
                style={field}
                placeholder={tx('treatments.days')}
                placeholderTextColor={c.textFaint}
                value={phi}
                onChangeText={(v) => setPhi(digitsOnly(v))}
                keyboardType="number-pad"
                maxLength={3}
                editable={!busy}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={label}>{tx('treatments.reEntry')}</Text>
              <TextInput
                style={field}
                placeholder={tx('treatments.hours')}
                placeholderTextColor={c.textFaint}
                value={rei}
                onChangeText={(v) => setRei(digitsOnly(v))}
                keyboardType="number-pad"
                maxLength={3}
                editable={!busy}
              />
            </View>
          </View>

          <View>
            <Text style={label}>{tx('treatments.note')}</Text>
            <TextInput
              style={{ ...field, height: 80, paddingTop: 14, textAlignVertical: 'top' }}
              placeholder={tx('treatments.notePlaceholder')}
              placeholderTextColor={c.textFaint}
              value={note}
              onChangeText={setNote}
              multiline
              editable={!busy}
            />
          </View>

          <PressableScale
            onPress={save}
            disabled={!canSave}
            haptic="medium"
            accessibilityLabel={tx('treatments.save')}
            style={{ backgroundColor: canSave ? c.primary : c.border, borderRadius: 14, paddingVertical: 15, alignItems: 'center' }}
          >
            <Text style={{ color: canSave ? c.onPrimary : c.textFaint, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('treatments.save')}</Text>
          </PressableScale>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
