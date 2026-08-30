// Everything that used to live inside the drawer, on a screen of its own. A
// navigation surface should navigate; controls belong somewhere a farmer can
// find them again.

import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ClipboardCheck, Globe, HelpCircle, Info, LogOut, Sparkles, User } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore, type ThemeMode } from '@/core/store/appStore';
import { useTheme } from '@/core/theme/useTheme';
import { Button, ListGroup, ListRow, Segmented, StackHeader, Text } from '@/core/ui';
import { useAuth } from '@/features/auth/AuthProvider';
import { LanguageSheet, type LangOption } from '@/features/settings/LanguageSheet';

// Endonyms (a language's own name) stay untranslated; display labels come from i18n.
const NATIVE: Record<string, string> = { en: 'English', ee: 'Eʋegbe', gaa: 'Gã' };
const LANG_CODES = ['en', 'tw', 'ee', 'gaa', 'dag', 'ha'];
// Locales with a real translation bundle. Others show as "coming soon" until
// the Khaya-translated bundles land.
const AVAILABLE = new Set(['en', 'tw']);

const MODES: ThemeMode[] = ['system', 'light', 'dark'];

export default function Settings() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const { session, signOut } = useAuth();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const contributeData = useAppStore((s) => s.contributeData);
  const setContributeData = useAppStore((s) => s.setContributeData);
  const [langOpen, setLangOpen] = useState(false);

  const authed = session.kind === 'authenticated';
  const languages: LangOption[] = LANG_CODES.map((code) => ({
    code,
    label: tx(`languages.${code}`),
    native: NATIVE[code],
    available: AVAILABLE.has(code),
  }));

  function sectionLabel(key: string) {
    return (
      <Text variant="caption" tone="muted" style={{ marginBottom: t.spacing.sm, marginLeft: t.spacing.xs }}>
        {tx(key)}
      </Text>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <StackHeader title={tx('settings.title')} onBack={() => router.back()} backLabel={tx('a11y.goBack')} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: t.spacing.gutter,
          paddingBottom: insets.bottom + t.spacing.xl,
          gap: t.spacing.xl,
        }}
      >
        {/* who you are */}
        <View style={{ gap: t.spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: t.radius.pill,
                backgroundColor: c.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <User size={24} color={c.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="heading" numberOfLines={1}>
                {authed ? (session.email ?? tx('settings.synced')) : tx('settings.guest')}
              </Text>
              <Text variant="caption" tone="muted">
                {authed ? tx('settings.synced') : tx('settings.signInPrompt')}
              </Text>
            </View>
          </View>
          {!authed && (
            <Button
              title={tx('settings.signIn')}
              onPress={() => router.push('/auth/sign-in')}
            />
          )}
        </View>

        {/* appearance */}
        <View>
          {sectionLabel('settings.appearance')}
          <Segmented
            value={themeMode}
            onChange={setThemeMode}
            options={MODES.map((m) => ({ value: m, label: tx(`settings.${m}`) }))}
          />
        </View>

        {/* language + data */}
        <View>
          {sectionLabel('settings.preferences')}
          <ListGroup>
            <ListRow
              icon={Globe}
              label={tx('settings.language')}
              value={tx(`languages.${language}`)}
              onPress={() => setLangOpen(true)}
            />
            <ListRow
              icon={Sparkles}
              label={tx('consent.title')}
              subtitle={tx('consent.body')}
              chevron={false}
              trailing={
                <Switch
                  value={contributeData}
                  onValueChange={setContributeData}
                  trackColor={{ false: c.border, true: c.primary }}
                  accessibilityLabel={tx('consent.title')}
                />
              }
            />
          </ListGroup>
        </View>

        {/* everything else */}
        <View>
          {sectionLabel('settings.more')}
          <ListGroup>
            <ListRow icon={ClipboardCheck} label={tx('treatments.title')} onPress={() => router.push('/sprays')} />
            <ListRow icon={HelpCircle} label={tx('settings.help')} onPress={() => router.push('/help')} />
            <ListRow icon={Info} label={tx('settings.about')} onPress={() => router.push('/about')} />
          </ListGroup>
        </View>

        {authed && (
          <ListGroup>
            <ListRow icon={LogOut} label={tx('settings.signOut')} destructive chevron={false} onPress={signOut} />
          </ListGroup>
        )}

        <Text variant="caption" tone="faint" center>
          {tx('settings.version')}
        </Text>
      </ScrollView>

      <LanguageSheet
        visible={langOpen}
        languages={languages}
        current={language}
        onSelect={setLanguage}
        onClose={() => setLangOpen(false)}
      />
    </View>
  );
}
