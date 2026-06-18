import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Calendar, Filter, Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { severityColors, type Severity } from '@/core/theme/tokens';
import { useTheme } from '@/core/theme/useTheme';
import { PressableScale } from '@/core/ui/PressableScale';

const GROUPS = [
  {
    titleKey: 'today',
    items: [
      { id: 'cassava-mosaic', emoji: '🌿', crop: 'Cassava', disease: 'Mosaic disease', time: '08:14', sev: 'high' as Severity },
      { id: 'maize-leaf-spot', emoji: '🌽', crop: 'Maize', disease: 'Leaf spot', time: '07:02', sev: 'moderate' as Severity },
    ],
  },
  {
    titleKey: 'yesterday',
    items: [
      { id: 'tomato-healthy', emoji: '🍅', crop: 'Tomato', disease: 'Healthy', time: '17:40', sev: 'good' as Severity },
      { id: 'cassava-mosaic', emoji: '🥜', crop: 'Cashew', disease: 'Anthracnose', time: '11:23', sev: 'moderate' as Severity },
    ],
  },
];

export default function History() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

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

        {GROUPS.map((group) => (
          <View key={group.titleKey} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} color={c.textMuted} />
              <Text style={{ color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx(`history.${group.titleKey}`)}</Text>
            </View>
            {group.items.map((it, idx) => {
              const sc = severityColors(it.sev, c);
              return (
                <PressableScale key={`${it.id}-${idx}`} onPress={() => router.push(`/disease/${it.id}`)} style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 26 }}>{it.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{it.disease}</Text>
                    <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{it.crop} · {it.time}</Text>
                  </View>
                  <View style={{ backgroundColor: sc.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                    <Text style={{ color: sc.fg, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx(`severity.${it.sev}`)}</Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
