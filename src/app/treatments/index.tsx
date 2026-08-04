import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CheckCircle2, HelpCircle, Plus, ShieldAlert, X } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCard, useTheme } from '@/core/theme/useTheme';
import type { Treatment } from '@/core/types';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { PressableScale } from '@/core/ui/PressableScale';
import { Stagger } from '@/core/ui/Stagger';
import { useAuth } from '@/features/auth/AuthProvider';
import { cropSafety, hoursToReEntry, type CropSafety } from '@/features/treatments/safety';
import { listTreatments } from '@/lib/db';

function dateLabel(iso: string): string {
  return new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export default function Treatments() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const card = useCard();
  const { session } = useAuth();
  const owner = session.userId ?? 'guest';
  const [treatments, setTreatments] = useState<Treatment[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listTreatments(owner).then((r) => {
        if (active) setTreatments(r);
      });
      return () => {
        active = false;
      };
    }, [owner]),
  );

  const safety = cropSafety(treatments);

  function safetyVisual(s: CropSafety) {
    if (s.state === 'waiting') {
      return { bg: c.warningBg, fg: c.warning, icon: <ShieldAlert size={20} color={c.warning} />, text: tx('treatments.waitDays', { count: s.daysToHarvest }) };
    }
    if (s.state === 'unknown') {
      return { bg: c.infoBg, fg: c.info, icon: <HelpCircle size={20} color={c.info} />, text: tx('treatments.unknownWait') };
    }
    return { bg: c.successBg, fg: c.success, icon: <CheckCircle2 size={20} color={c.success} />, text: tx('treatments.safeToHarvest') };
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 24 }}>{tx('treatments.title')}</Text>
        <PressableScale onPress={() => router.back()} accessibilityLabel={tx('a11y.goBack')} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
          <X size={20} color={c.text} />
        </PressableScale>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 100, gap: 14 }} showsVerticalScrollIndicator={false}>
        {safety.length > 0 && (
          <Stagger delay={60}>
            <View style={{ gap: 10 }}>
              <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17 }}>{tx('treatments.harvestSafety')}</Text>
              {safety.map((s) => {
                const v = safetyVisual(s);
                return (
                  <View key={s.crop} style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: v.bg, alignItems: 'center', justifyContent: 'center' }}>
                      {v.icon}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx(`crops.${s.crop}`, { defaultValue: s.crop })}</Text>
                      <Text style={{ color: v.fg, fontFamily: 'Inter_500Medium', fontSize: 13, marginTop: 2 }}>{v.text}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </Stagger>
        )}

        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 17, marginTop: 4 }}>{tx('treatments.history')}</Text>

        {treatments.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 40, gap: 14 }}>
            <FloraMascot size={100} expression="happy" />
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 280 }}>{tx('treatments.empty')}</Text>
          </View>
        ) : (
          treatments.map((r, i) => {
            const reEntry = hoursToReEntry(r);
            return (
              <Stagger key={r.id} delay={i * 60}>
                <View style={card}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15, flex: 1 }} numberOfLines={1}>{r.product}</Text>
                    <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 12 }}>{dateLabel(r.appliedAt)}</Text>
                  </View>
                  <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 3 }}>
                    {tx(`crops.${r.crop}`, { defaultValue: r.crop })}
                    {r.preHarvestDays != null ? ` · ${tx('treatments.phiShort', { count: r.preHarvestDays })}` : ''}
                  </Text>
                  {reEntry != null && reEntry > 0 && (
                    <Text style={{ color: c.warningFg, fontFamily: 'Inter_500Medium', fontSize: 12, marginTop: 6 }}>
                      {tx('treatments.reEntryWait', { count: reEntry })}
                    </Text>
                  )}
                  {r.note ? (
                    <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 6 }}>{r.note}</Text>
                  ) : null}
                </View>
              </Stagger>
            );
          })
        )}
      </ScrollView>

      <View style={{ position: 'absolute', left: 20, right: 20, bottom: insets.bottom + 18 }}>
        <PressableScale
          onPress={() => router.push('/treatments/log')}
          haptic="medium"
          accessibilityLabel={tx('treatments.logTitle')}
          style={{ backgroundColor: c.primary, borderRadius: 14, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Plus size={20} color={c.onPrimary} />
          <Text style={{ color: c.onPrimary, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('treatments.logTitle')}</Text>
        </PressableScale>
      </View>
    </View>
  );
}
