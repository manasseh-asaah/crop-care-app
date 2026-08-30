import { useScrollToTop } from '@react-navigation/native';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Search, SearchX, X } from 'lucide-react-native';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, RefreshControl, ScrollView, SectionList, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRefresh } from '@/core/hooks/useRefresh';
import { typography } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';
import type { Scan } from '@/core/types';
import { Chip, EmptyState, ListRow, Pill, PressableScale, ScanThumb, SwipeToDelete, Text } from '@/core/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { type ScanSummary, summarize } from '@/features/diagnosis/content';
import { deleteScanEverywhere } from '@/features/diagnosis/deleteScanEverywhere';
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

  const load = useCallback(async () => setScans(await listScans(owner)), [owner]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const listRef = useRef<SectionList<Row>>(null);
  useScrollToTop(listRef as never);
  const { refreshing, onRefresh } = useRefresh(load);

  function confirmDelete(scan: Scan) {
    Alert.alert(tx('disease.deleteTitle'), tx('disease.deleteBody'), [
      { text: tx('common.cancel'), style: 'cancel' },
      {
        text: tx('disease.deleteConfirm'),
        style: 'destructive',
        onPress: async () => {
          // Drop it locally first so the row leaves under the farmer's thumb,
          // rather than after a round trip they cannot see.
          setScans((prev) => prev.filter((s) => s.id !== scan.id));
          await deleteScanEverywhere(scan.id, scan.imageUri);
        },
      },
    ]);
  }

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
    <View style={{ gap: t.spacing.lg, paddingBottom: t.spacing.lg }}>
      <Text variant="title">{tx('history.title')}</Text>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.spacing.sm,
          backgroundColor: c.surface,
          borderRadius: t.radius.control,
          paddingHorizontal: t.spacing.md,
          height: t.hit.action,
        }}
      >
        <Search size={18} color={c.textFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={tx('history.searchPlaceholder')}
          placeholderTextColor={c.textFaint}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel={tx('history.searchPlaceholder')}
          style={{ flex: 1, color: c.text, ...typography.label, paddingVertical: 0 }}
        />
        {query.length > 0 && (
          <PressableScale onPress={() => setQuery('')} accessibilityLabel={tx('common.cancel')} hitSlop={8}>
            <X size={16} color={c.textFaint} />
          </PressableScale>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.spacing.sm }}>
        {CROPS.map((k) => (
          <Chip key={k} label={tx(`crops.${k}`)} selected={crop === k} onPress={() => setCrop(k)} />
        ))}
      </ScrollView>
    </View>
  );

  const empty =
    scans.length === 0 ? (
      <EmptyState body={tx('history.empty')} expression="sleepy" />
    ) : (
      <View style={{ alignItems: 'center', paddingTop: t.spacing.xxl, gap: t.spacing.md }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: t.radius.pill,
            backgroundColor: c.surfaceAlt,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <SearchX size={30} color={c.textFaint} />
        </View>
        <Text variant="body" tone="muted" center style={{ maxWidth: 260 }}>
          {tx('history.noResults')}
        </Text>
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <SectionList
        ref={listRef}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} />
        }
        sections={sections}
        keyExtractor={({ scan }) => scan.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          paddingTop: insets.top + t.spacing.md,
          paddingHorizontal: t.spacing.gutter,
          paddingBottom: t.spacing.xl,
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        renderSectionHeader={({ section }) => (
          <Text variant="caption" tone="muted" style={{ paddingTop: t.spacing.md, paddingBottom: t.spacing.sm }}>
            {tx(`history.${section.bucket}`)}
          </Text>
        )}
        renderItem={({ item, index, section }) => {
          // A section is one grouped list, so only its first and last rows are
          // rounded and every row after the first carries the separator.
          const first = index === 0;
          const last = index === section.data.length - 1;
          return (
            <View
              style={{
                backgroundColor: c.surface,
                borderTopLeftRadius: first ? t.radius.card : 0,
                borderTopRightRadius: first ? t.radius.card : 0,
                borderBottomLeftRadius: last ? t.radius.card : 0,
                borderBottomRightRadius: last ? t.radius.card : 0,
                overflow: 'hidden',
              }}
            >
              {!first && <View style={{ height: 1, backgroundColor: c.border, marginLeft: t.spacing.lg }} />}
              <SwipeToDelete label={tx('history.deleteAction')} onDelete={() => confirmDelete(item.scan)}>
                <View style={{ backgroundColor: c.surface }}>
                  <ListRow
                    leading={<ScanThumb uri={item.scan.imageUri} crop={item.sum.crop} size={44} />}
                    label={tx(item.sum.nameKey, { defaultValue: item.sum.name })}
                    subtitle={
                      item.sum.identified
                        ? `${tx(item.sum.cropKey, { defaultValue: item.sum.crop })} · ${timeLabel(item.scan.createdAt)}`
                        : timeLabel(item.scan.createdAt)
                    }
                    trailing={
                      item.sum.identified ? (
                        <Pill label={tx(`severity.${item.sum.severity}`)} tone={item.sum.severity} />
                      ) : undefined
                    }
                    onPress={() => router.push(`/disease/${item.scan.id}`)}
                  />
                </View>
              </SwipeToDelete>
            </View>
          );
        }}
      />
    </View>
  );
}
