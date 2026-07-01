import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import { FloraMascot } from '@/core/ui/FloraMascot';
import { PressableScale } from '@/core/ui/PressableScale';

export default function About() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

  const paragraphs = tx('about.paragraphs', { returnObjects: true }) as string[];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'flex-end' }}>
        <PressableScale onPress={() => router.back()} accessibilityLabel={tx('a11y.goBack')} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}>
          <X size={20} color={c.text} />
        </PressableScale>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: insets.bottom + 24, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <FloraMascot size={110} expression="happy" />
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26, marginTop: 14 }}>{tx('about.appName')}</Text>
        <Text style={{ color: c.textMuted, fontFamily: 'Inter_500Medium', fontSize: 14 }}>{tx('drawer.version')}</Text>

        <View style={{ gap: 14, marginTop: 24 }}>
          {paragraphs.map((p) => (
            <Text key={p} style={{ color: c.text, fontFamily: 'Inter_400Regular', fontSize: 14.5, lineHeight: 22 }}>{p}</Text>
          ))}
        </View>

        <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 24, textAlign: 'center' }}>{tx('disease.disclaimer')}</Text>
        <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 12 }}>{tx('about.copyright')}</Text>
      </ScrollView>
    </View>
  );
}
