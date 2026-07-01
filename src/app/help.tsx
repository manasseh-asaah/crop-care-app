import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Camera, CloudOff, Languages, Mail, ShieldCheck, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import { PressableScale } from '@/core/ui/PressableScale';

const TOPICS = [
  { key: 'scanning', Icon: Camera },
  { key: 'offline', Icon: CloudOff },
  { key: 'languages', Icon: Languages },
  { key: 'privacy', Icon: ShieldCheck },
] as const;

export default function Help() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 24 }}>{tx('help.title')}</Text>
        <PressableScale onPress={() => router.back()} accessibilityLabel={tx('a11y.goBack')} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
          <X size={20} color={c.text} />
        </PressableScale>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 24, gap: 14 }} showsVerticalScrollIndicator={false}>
        {TOPICS.map(({ key, Icon }) => (
          <View key={key} style={{ backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 16, flexDirection: 'row', gap: 14 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.successBg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={20} color={c.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx(`help.topics.${key}.title`)}</Text>
              <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 20, marginTop: 4 }}>{tx(`help.topics.${key}.body`)}</Text>
            </View>
          </View>
        ))}

        <View style={{ backgroundColor: c.surfaceAlt, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 }}>
          <Mail size={20} color={c.textMuted} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 14.5 }}>{tx('help.contactTitle')}</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{tx('help.contactEmail')}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
