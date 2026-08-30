import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import { FloraMascot, StackHeader, Text } from '@/core/ui';

export default function About() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const { t: tx } = useTranslation();

  const paragraphs = tx('about.paragraphs', { returnObjects: true }) as string[];

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StackHeader title={tx('settings.about')} onBack={() => router.back()} backLabel={tx('a11y.goBack')} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.lg,
        }}
      >
        <View style={{ alignItems: 'center', gap: t.spacing.sm, paddingVertical: t.spacing.lg }}>
          <FloraMascot size={104} expression="happy" />
          <Text variant="title">{tx('about.appName')}</Text>
          <Text variant="caption" tone="muted">
            {tx('settings.version')}
          </Text>
        </View>

        {paragraphs.map((p) => (
          <Text key={p} variant="body">
            {p}
          </Text>
        ))}

        <Text variant="caption" tone="faint" center style={{ marginTop: t.spacing.md }}>
          {tx('disease.disclaimer')}
        </Text>
        <Text variant="caption" tone="faint" center>
          {tx('about.copyright')}
        </Text>
      </ScrollView>
    </View>
  );
}
