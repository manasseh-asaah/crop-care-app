import { useScrollToTop } from '@react-navigation/native';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CheckCircle2, HelpCircle, Plus, ShieldAlert } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRefresh } from '@/core/hooks/useRefresh';
import { useTheme } from '@/core/theme/useTheme';
import type { Treatment } from '@/core/types';
import { Button, EmptyState, ListGroup, ListRow, Pill, Stagger, Text } from '@/core/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { TabScreenHeader } from '@/features/navigation/TabScreenHeader';
import { cropSafety, hoursToReEntry, type CropSafety } from '@/features/treatments/safety';
import { listTreatments } from '@/lib/db';

function dateLabel(iso: string): string {
  return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export default function Sprays() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';
  const [treatments, setTreatments] = useState<Treatment[]>([]);

  const load = useCallback(async () => setTreatments(await listTreatments(owner)), [owner]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const { refreshing, onRefresh } = useRefresh(load);

  const safety = cropSafety(treatments);

  // Waiting is a warning, unknown is a question, clear is good news — carried
  // by the icon and the pill's shape as well as by colour.
  function safetyVisual(s: CropSafety) {
    if (s.state === 'waiting') {
      return {
        icon: <ShieldAlert size={20} color={c.warningFg} />,
        tone: 'moderate' as const,
        text: tx('treatments.waitDays', { count: s.daysToHarvest }),
      };
    }
    if (s.state === 'unknown') {
      return {
        icon: <HelpCircle size={20} color={c.infoFg} />,
        tone: 'info' as const,
        text: tx('treatments.unknownWait'),
      };
    }
    return {
      icon: <CheckCircle2 size={20} color={c.successFg} />,
      tone: 'good' as const,
      text: tx('treatments.safeToHarvest'),
    };
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <TabScreenHeader title={tx('treatments.title')} />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingTop: t.spacing.lg,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.xl,
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} />
        }
      >
        {safety.length > 0 && (
          <Stagger delay={0}>
            <View style={{ gap: t.spacing.md }}>
              <Text variant="heading">{tx('treatments.harvestSafety')}</Text>
              <ListGroup>
                {safety.map((s) => {
                  const v = safetyVisual(s);
                  return (
                    <ListRow
                      key={s.crop}
                      leading={v.icon}
                      label={tx(`crops.${s.crop}`, { defaultValue: s.crop })}
                      chevron={false}
                      trailing={<Pill label={v.text} tone={v.tone} />}
                    />
                  );
                })}
              </ListGroup>
            </View>
          </Stagger>
        )}

        <Button title={tx('treatments.logTitle')} icon={Plus} onPress={() => router.push('/treatments/log')} />

        <View style={{ gap: t.spacing.md }}>
          <Text variant="heading">{tx('treatments.history')}</Text>

          {treatments.length === 0 ? (
            <EmptyState body={tx('treatments.empty')} expression="happy" />
          ) : (
            <ListGroup>
              {treatments.map((r) => {
                const reEntry = hoursToReEntry(r);
                const parts = [tx(`crops.${r.crop}`, { defaultValue: r.crop })];
                if (r.preHarvestDays != null) parts.push(tx('treatments.phiShort', { count: r.preHarvestDays }));
                if (r.note) parts.push(r.note);
                return (
                  <ListRow
                    key={r.id}
                    label={r.product}
                    subtitle={parts.join(' · ')}
                    value={dateLabel(r.appliedAt)}
                    chevron={false}
                    trailing={
                      reEntry != null && reEntry > 0 ? (
                        <Pill label={tx('treatments.reEntryWait', { count: reEntry })} tone="moderate" />
                      ) : undefined
                    }
                  />
                );
              })}
            </ListGroup>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
