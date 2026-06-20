import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Calendar, Filter, Search } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { severityColors } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';
import type { Scan } from '@/core/types';
import { PressableScale } from '@/core/ui/PressableScale';
import { useAuth } from '@/features/auth/AuthProvider';
import { summarize } from '@/features/diagnosis/content';
import { listScans } from '@/lib/db';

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

export default function History() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';
  const [scans, setScans] = useState<Scan[]>([]);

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

  const order: Bucket[] = ['today', 'yesterday', 'earlier'];
  const groups = order
    .map((bucket) => ({ bucket, items: scans.filter((s) => bucketFor(s.createdAt) === bucket) }))
    .filter((g) => g.items.length > 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24, gap: 16 }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26 }}>{tx('history.title')}</Text>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, borderRadius: 12, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, height: 46 }}>
            <Search size={18} color={c.textFaint} />
            <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 14 }}>{tx('history.searchPlaceholder')}</Text>
          </View>
          <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
            <Filter size={18} color={c.textMuted} />
          </View>
        </View>

        {scans.length === 0 ? (
          <View style={{ alignItems: 'center', paddingTop: 80, gap: 12 }}>
            <Text style={{ fontSize: 48 }}>🌱</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 15, textAlign: 'center', maxWidth: 260 }}>{tx('history.empty')}</Text>
          </View>
        ) : (
          groups.map((group) => (
            <View key={group.bucket} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} color={c.textMuted} />
                <Text style={{ color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx(`history.${group.bucket}`)}</Text>
              </View>
              {group.items.map((scan) => {
                const it = summarize(scan);
                const sc = severityColors(it.severity, c);
                return (
                  <PressableScale key={scan.id} onPress={() => router.push(`/disease/${scan.id}`)} style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 26 }}>{it.emoji}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{it.name}</Text>
                      <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{it.crop} · {timeLabel(scan.createdAt)}</Text>
                    </View>
                    <View style={{ backgroundColor: sc.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                      <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${it.severity}`)}</Text>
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
