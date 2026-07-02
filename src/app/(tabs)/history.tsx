import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Calendar, Search, X } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { severityColors } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';
import type { Scan } from '@/core/types';
import { PressableScale } from '@/core/ui/PressableScale';
import { ScanThumb } from '@/core/ui/ScanThumb';
import { useAuth } from '@/features/auth/AuthProvider';
import { type ScanSummary, summarize } from '@/features/diagnosis/content';
import { listScans } from '@/lib/db';

const CROPS = ['all', 'cashew', 'cassava', 'maize', 'tomato', 'cocoa'];

type Bucket = 'today' | 'yesterday' | 'earlier';

function bucketFor(iso: string): Bucket {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const ms = new Date(iso).getTime();
  if (ms >= startOfToday.getTime()) return 'today';
  if (ms >= startOfToday.getTime() - 86400000) return 'yesterday';
  return 'earlier';
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function matchesQuery(sum: ScanSummary, query: string, crop: string): boolean {
  if (crop !== 'all' && sum.crop.toLowerCase() !== crop) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return sum.name.toLowerCase().includes(q) || sum.crop.toLowerCase().includes(q);
}

export default function History() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';
  const [scans, setScans] = useState<Scan[]>([]);
  const [query, setQuery] = useState('');
  const [crop, setCrop] = useState('all');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listScans(owner).then((s) => {
        if (active) setScans(s);
      });
      return () => {
        active = false;
      };
    }, [owner]),
  );

  const card = {
    backgroundColor: c.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: t.dark ? 1 : 0,
    borderColor: c.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: t.dark ? 0 : 0.05,
    shadowRadius: 8,
    elevation: t.dark ? 0 : 2,
  } as const;

  const filtered = useMemo(() => {
    return scans
      .map((scan) => ({ scan, sum: summarize(scan) }))
      .filter(({ sum }) => matchesQuery(sum, query, crop));
  }, [scans, query, crop]);

  const order: Bucket[] = ['today', 'yesterday', 'earlier'];
  const groups = order
    .map((bucket) => ({ bucket, items: filtered.filter(({ scan }) => bucketFor(scan.createdAt) === bucket) }))
    .filter((g) => g.items.length > 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24, gap: 16 }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26 }}>{tx('history.title')}</Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, height: 46 }}>
          <Search size={18} color={c.textFaint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tx('history.searchPlaceholder')}
            placeholderTextColor={c.textFaint}
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel={tx('history.searchPlaceholder')}
            style={{ flex: 1, color: c.text, fontFamily: 'Inter_400Regular', fontSize: 14, paddingVertical: 0 }}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel={tx('common.cancel')} hitSlop={8}>
              <X size={16} color={c.textFaint} />
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {CROPS.map((k) => {
            const active = crop === k;
            return (
              <Pressable key={k} onPress={() => setCrop(k)} accessibilityRole="button" style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: active ? c.primary : c.surface, borderWidth: 1, borderColor: active ? c.primary : c.border }}>
                <Text style={{ color: active ? c.onPrimary : c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx(`crops.${k}`)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {scans.length === 0 ? (
          <View style={{ alignItems: 'center', paddingTop: 80, gap: 12 }}>
            <Text style={{ fontSize: 48 }}>🌱</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center', maxWidth: 260 }}>{tx('history.empty')}</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={{ alignItems: 'center', paddingTop: 60, gap: 12 }}>
            <Text style={{ fontSize: 40 }}>🔍</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center', maxWidth: 260 }}>{tx('history.noResults')}</Text>
          </View>
        ) : (
          groups.map((group) => (
            <View key={group.bucket} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color={c.textMuted} />
                <Text style={{ color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx(`history.${group.bucket}`)}</Text>
              </View>
              {group.items.map(({ scan, sum }) => {
                const sc = severityColors(sum.severity, c);
                return (
                  <PressableScale key={scan.id} onPress={() => router.push(`/disease/${scan.id}`)} style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <ScanThumb uri={scan.imageUri} emoji={sum.emoji} fallbackColor={c.surfaceAlt} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{sum.name}</Text>
                      <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{sum.crop} · {timeLabel(scan.createdAt)}</Text>
                    </View>
                    <View style={{ backgroundColor: sc.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                      <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${sum.severity}`)}</Text>
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
