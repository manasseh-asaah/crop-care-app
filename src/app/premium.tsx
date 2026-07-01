import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Cloud, Crown, Layers, ScanLine, Sparkles, Star, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import { PressableScale } from '@/core/ui/PressableScale';

const BENEFITS = [
  { key: 'fullPlant', Icon: ScanLine },
  { key: 'multiDisease', Icon: Layers },
  { key: 'cloudDiagnosis', Icon: Cloud },
  { key: 'priority', Icon: Star },
] as const;

export default function Premium() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style="light" />
      <LinearGradient colors={['#052E16', '#166534', '#16A34A']} style={{ paddingTop: insets.top + 16, paddingBottom: 32, paddingHorizontal: 24 }}>
        <PressableScale onPress={() => router.back()} accessibilityLabel={tx('a11y.goBack')} style={{ alignSelf: 'flex-end', width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
        <X size={22} color="#FFFFFF" />
        </PressableScale>
        <View style={{ alignItems: 'center', marginTop: 8, gap: 12 }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' }}>
            <Crown size={40} color="#FDE68A" />
          </View>
          <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 28 }}>{tx('premium.title')}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_500Medium', fontSize: 15, textAlign: 'center', maxWidth: 300 }}>{tx('premium.subtitle')}</Text>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 14 }}>
          {BENEFITS.map(({ key, Icon }) => (
            <View key={key} style={{ flexDirection: 'row', gap: 14, backgroundColor: c.surface, borderRadius: 14, borderWidth: 1, borderColor: c.border, padding: 16 }}>
              <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c.successBg, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={22} color={c.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15.5 }}>{tx(`premium.benefits.${key}.title`)}</Text>
                <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 19, marginTop: 2 }}>{tx(`premium.benefits.${key}.body`)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ marginTop: 24, backgroundColor: c.surfaceAlt, borderRadius: 16, padding: 18, alignItems: 'center', gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} color={c.primary} />
            <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 16 }}>{tx('premium.comingSoon')}</Text>
          </View>
          <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 20, textAlign: 'center' }}>{tx('premium.freePromise')}</Text>
        </View>

        <View style={{ marginTop: 20, backgroundColor: c.border, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('premium.cta')}</Text>
        </View>
      </ScrollView>
    </View>
  );
}
