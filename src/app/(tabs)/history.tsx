import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Calendar, Search, SearchX, X } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, SectionList, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { severityColors } from '@/core/theme/tokens';
import { useCard, useTheme } from '@/core/theme/useTheme';
import type { Scan } from '@/core/types';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { PressableScale } from '@/core/ui/PressableScale';
import { ScanThumb } from '@/core/ui/ScanThumb';
import { useAuth } from '@/features/auth/AuthProvider';
import { type ScanSummary, summarize } from '@/features/diagnosis/content';
import { listScans } from '@/lib/db';

const CROPS = ['all', 'cashew', 'cassava', 'maize', 'tomato', 'cocoa'];

type Bucket = 'today' | 'yesterday' | 'earlier';

interface Row {
  scan: Scan;
  sum: ScanSummary;
}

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

  const card = { ...useCard(), borderRadius: 16, padding: 12 };

  const sections = useMemo(() => {
    const filtered: Row[] = scans
      .map((scan) => ({ scan, sum: summarize(scan) }))
      .filter(({ sum }) => matchesQuery(sum, query, crop));
    const order: Bucket[] = ['today', 'yesterday', 'earlier'];
    return order
      .map((bucket) => ({ bucket, data: filtered.filter(({ scan }) => bucketFor(scan.createdAt) === bucket) }))
      .filter((s) => s.data.length > 0);
  }, [scans, query, crop]);

  const header = (
    <View style={{ gap: 16, paddingBottom: 16 }}>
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
            <Pressable key={k} onPress={() => setCrop(k)} accessibilityRole="button" accessibilityState={{ selected: active }} style={{ paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: active ? c.primary : c.surface, borderWidth: 1, borderColor: active ? c.primary : c.border }}>
              <Text style={{ color: active ? c.onPrimary : c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx(`crops.${k}`)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  const empty = scans.length === 0 ? (
    <View style={{ alignItems: 'center', paddingTop: 56, gap: 14 }}>
      <FloraMascot size={100} expression="sleepy" />
      <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 260 }}>{tx('history.empty')}</Text>
    </View>
  ) : (
    <View style={{ alignItems: 'center', paddingTop: 48, gap: 12 }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
        <SearchX size={30} color={c.textFaint} />
      </View>
      <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center', maxWidth: 260 }}>{tx('history.noResults')}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <SectionList
        sections={sections}
        keyExtractor={({ scan }) => scan.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24 }}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        renderSectionHeader={({ section }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 6, paddingBottom: 10 }}>
            <Calendar size={14} color={c.textMuted} />
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx(`history.${section.bucket}`)}</Text>
          </View>
        )}
        renderItem={({ item }) => {
          const sc = severityColors(item.sum.severity, c);
          return (
            <PressableScale onPress={() => router.push(`/disease/${item.scan.id}`)} style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <ScanThumb uri={item.scan.imageUri} crop={item.sum.crop} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx(item.sum.nameKey, { defaultValue: item.sum.name })}</Text>
                <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx(item.sum.cropKey, { defaultValue: item.sum.crop })} · {timeLabel(item.scan.createdAt)}</Text>
              </View>
              <View style={{ backgroundColor: sc.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${item.sum.severity}`)}</Text>
              </View>
            </PressableScale>
          );
        }}
      />
    </View>
  );
}
