import { ChevronRight, Globe, HelpCircle, Info, LogOut, User } from 'lucide-react-native';
import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore, type ThemeMode } from '@/core/store/appStore';
import { useTheme } from '@/core/theme/useTheme';
import { PressableScale } from '@/core/ui/PressableScale';

import { LanguageSheet, type LangOption } from './LanguageSheet';

const LANGUAGES: LangOption[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'tw', label: 'Twi' },
  { code: 'ee', label: 'Ewe', native: 'Eʋegbe' },
  { code: 'gaa', label: 'Ga', native: 'Gã' },
  { code: 'dag', label: 'Dagbani' },
  { code: 'ha', label: 'Hausa' },
];

const MODES: { key: ThemeMode; label: string }[] = [
  { key: 'system', label: 'System' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
];

export function DrawerContent() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const t = useTheme();
  const c = t.colors;
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const [langOpen, setLangOpen] = useState(false);

  const panelW = width * 0.74;
  const currentLang = LANGUAGES.find((l) => l.code === language)?.label ?? 'English';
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
            <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 18 }}>Guest</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>Sign in to sync your scans</Text>
          </View>
        </View>
        <PressableScale style={{ backgroundColor: c.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' }} haptic="medium">
          <Text style={{ color: c.onPrimary, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>Sign in</Text>
        </PressableScale>

        {/* appearance */}
        <View>
          <Text style={sectionLabel}>Appearance</Text>
          <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: c.border }}>
            {MODES.map((m) => {
              const active = themeMode === m.key;
              return (
                <PressableScale
                  key={m.key}
                  onPress={() => setThemeMode(m.key)}
                  scaleTo={0.97}
                  style={{ flex: 1, paddingVertical: 9, borderRadius: 9, backgroundColor: active ? c.primary : 'transparent', alignItems: 'center' }}
                >
                  <Text style={{ color: active ? c.onPrimary : c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>{m.label}</Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        {/* language (single row → sheet) */}
        <View>
          <Text style={sectionLabel}>Language</Text>
          <PressableScale
            onPress={() => setLangOpen(true)}
            scaleTo={0.99}
            style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14 }}
          >
            <Globe size={20} color={c.textMuted} />
            <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_500Medium', fontSize: 15 }}>Language</Text>
            <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 14 }}>{currentLang}</Text>
            <ChevronRight size={18} color={c.textFaint} />
          </PressableScale>
        </View>

        {/* more */}
        <View>
          <Text style={sectionLabel}>More</Text>
          <View style={card}>
            <PressableScale scaleTo={0.99}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: c.border }}>
                <HelpCircle size={20} color={c.textMuted} />
                <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_500Medium', fontSize: 15 }}>Help & support</Text>
                <ChevronRight size={18} color={c.textFaint} />
              </View>
            </PressableScale>
            <PressableScale scaleTo={0.99}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 14 }}>
                <Info size={20} color={c.textMuted} />
                <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_500Medium', fontSize: 15 }}>About Crop Care</Text>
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
        <PressableScale style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.dangerBg, borderRadius: 14, paddingVertical: 14 }}>
          <LogOut size={18} color={c.danger} />
          <Text style={{ color: c.danger, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>Sign out</Text>
        </PressableScale>
        <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' }}>Crop Care v1.0.0</Text>
      </View>

      <LanguageSheet
        visible={langOpen}
        languages={LANGUAGES}
        current={language}
        onSelect={setLanguage}
        onClose={() => setLangOpen(false)}
      />
    </View>
  );
}
