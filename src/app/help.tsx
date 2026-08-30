import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Camera, CloudOff, Languages, Mail, ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import { ListGroup, ListRow, StackHeader } from '@/core/ui';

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
  const { t: tx } = useTranslation();

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StackHeader title={tx('help.title')} onBack={() => router.back()} backLabel={tx('a11y.goBack')} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingTop: t.spacing.sm,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.lg,
        }}
      >
        <ListGroup>
          {TOPICS.map(({ key, Icon }) => (
            <ListRow
              key={key}
              icon={Icon}
              label={tx(`help.topics.${key}.title`)}
              subtitle={tx(`help.topics.${key}.body`)}
              chevron={false}
            />
          ))}
        </ListGroup>

        <ListGroup>
          <ListRow icon={Mail} label={tx('help.contactTitle')} subtitle={tx('help.contactEmail')} chevron={false} />
        </ListGroup>
      </ScrollView>
    </View>
  );
}
