import { useRouter } from 'expo-router';
import { ChevronRight, Crown, Globe, HelpCircle, Info, LogOut, Sparkles, User } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore, type ThemeMode } from '@/core/store/appStore';
import { useTheme } from '@/core/theme/useTheme';
import { PressableScale } from '@/core/ui/PressableScale';
import { useAuth } from '@/features/auth/AuthProvider';

import { useDrawer } from './DrawerContext';
import { LanguageSheet, type LangOption } from './LanguageSheet';

// Endonyms (a language's own name) stay untranslated; display labels come from i18n.
const NATIVE: Record<string, string> = { en: 'English', ee: 'Eʋegbe', gaa: 'Gã' };
const LANG_CODES = ['en', 'tw', 'ee', 'gaa', 'dag', 'ha'];
// Locales with a real translation bundle. Others show as "coming soon" until the
// Khaya-translated bundles land.
const AVAILABLE = new Set(['en']);

const MODES: ThemeMode[] = ['system', 'light', 'dark'];

export function DrawerContent() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();
  const router = useRouter();
  const drawer = useDrawer();
  const { session, signOut } = useAuth();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const contributeData = useAppStore((s) => s.contributeData);
  const setContributeData = useAppStore((s) => s.setContributeData);
  const [langOpen, setLangOpen] = useState(false);

  const authed = session.kind === 'authenticated';

  function openSignIn() {
    drawer.close();
    router.push('/auth/sign-in');
  }

  function handleSignOut() {
    drawer.close();
    signOut();
  }

  function openRoute(path: '/premium' | '/help' | '/about') {
    drawer.close();
    router.push(path);
  }

  const languages: LangOption[] = LANG_CODES.map((code) => ({ code, label: tx(`languages.${code}`), native: NATIVE[code], available: AVAILABLE.has(code) }));
  const panelW = width * 0.74;
  const currentLang = tx(`languages.${language}`);
  const sectionLabel = { color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 8 } as const;
  const card = { backgroundColor: c.surface, borderRadius: 14, borderWidth: 1, borderColor: c.border, overflow: 'hidden' as const };

  return (
    <View
      style={{
        flex: 1,
        width: panelW,
        backgroundColor: c.bg,
        paddingTop: insets.top + 20,
        paddingBottom: insets.bottom + 18,
        paddingLeft: 20,
        paddingRight: 16,
      }}
    >
      {/* top group */}
      <View style={{ gap: 18 }}>
        {/* profile / sign-in */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border }}>
            <User size={26} color={c.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 18 }} numberOfLines={1}>{authed ? (session.email ?? tx('drawer.synced')) : tx('drawer.guest')}</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{authed ? tx('drawer.synced') : tx('drawer.signInPrompt')}</Text>
          </View>
        </View>
        {!authed && (
          <PressableScale onPress={openSignIn} accessibilityLabel={tx('drawer.signIn')} style={{ backgroundColor: c.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} haptic="medium">
            <Text style={{ color: c.onPrimary, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('drawer.signIn')}</Text>
          </PressableScale>
        )}

        {/* premium upsell */}
        <PressableScale onPress={() => openRoute('/premium')} accessibilityLabel={tx('premium.title')} scaleTo={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.successBg, borderRadius: 14, borderWidth: 1, borderColor: c.primary, paddingVertical: 13, paddingHorizontal: 14 }}>
          <Crown size={22} color={c.primary} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 15 }}>{tx('premium.title')}</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 12.5 }}>{tx('premium.drawerHint')}</Text>
          </View>
          <ChevronRight size={18} color={c.primary} />
        </PressableScale>

        {/* appearance */}
        <View>
          <Text style={sectionLabel}>{tx('drawer.appearance')}</Text>
          <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: c.border }}>
            {MODES.map((m) => {
              const active = themeMode === m;
              return (
                <PressableScale
                  key={m}
                  onPress={() => setThemeMode(m)}
                  scaleTo={0.97}
                  style={{ flex: 1, paddingVertical: 9, borderRadius: 9, backgroundColor: active ? c.primary : 'transparent', alignItems: 'center' }}
                >
                  <Text style={{ color: active ? c.onPrimary : c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{tx(`drawer.${m}`)}</Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        {/* language (single row → sheet) */}
        <View>
          <Text style={sectionLabel}>{tx('drawer.language')}</Text>
          <PressableScale
            onPress={() => setLangOpen(true)}
            scaleTo={0.99}
            style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14 }}
          >
            <Globe size={20} color={c.textMuted} />
            <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_500Medium', fontSize: 15 }}>{tx('drawer.language')}</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 14 }}>{currentLang}</Text>
            <ChevronRight size={18} color={c.textFaint} />
          </PressableScale>
        </View>

        {/* contribute data (opt-in) */}
        <View>
          <Text style={sectionLabel}>{tx('consent.section')}</Text>
          <View style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 }}>
            <Sparkles size={20} color={c.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontFamily: 'Inter_500Medium', fontSize: 14.5 }}>{tx('consent.title')}</Text>
              <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16, marginTop: 2 }}>{tx('consent.body')}</Text>
            </View>
            <Switch value={contributeData} onValueChange={setContributeData} trackColor={{ false: c.border, true: c.primary }} />
          </View>
        </View>

        {/* more */}
        <View>
          <Text style={sectionLabel}>{tx('drawer.more')}</Text>
          <View style={card}>
            <PressableScale scaleTo={0.99} onPress={() => openRoute('/help')} accessibilityLabel={tx('drawer.help')}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: c.border }}>
                <HelpCircle size={20} color={c.textMuted} />
                <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_500Medium', fontSize: 15 }}>{tx('drawer.help')}</Text>
                <ChevronRight size={18} color={c.textFaint} />
              </View>
            </PressableScale>
            <PressableScale scaleTo={0.99} onPress={() => openRoute('/about')} accessibilityLabel={tx('drawer.about')}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14 }}>
                <Info size={20} color={c.textMuted} />
                <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_500Medium', fontSize: 15 }}>{tx('drawer.about')}</Text>
                <ChevronRight size={18} color={c.textFaint} />
              </View>
            </PressableScale>
          </View>
        </View>
      </View>

      {/* spacer pushes footer to the bottom */}
      <View style={{ flex: 1 }} />

      {/* footer */}
      <View style={{ gap: 12 }}>
        {authed && (
          <PressableScale onPress={handleSignOut} accessibilityLabel={tx('drawer.signOut')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.dangerBg, borderRadius: 14, paddingVertical: 14 }}>
            <LogOut size={18} color={c.danger} />
            <Text style={{ color: c.danger, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{tx('drawer.signOut')}</Text>
          </PressableScale>
        )}
        <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' }}>{tx('drawer.version')}</Text>
      </View>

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
