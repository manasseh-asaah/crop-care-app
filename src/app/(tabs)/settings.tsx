import { Bell, ChevronRight, Globe, HelpCircle, LogOut, Shield } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore, type ThemeMode } from '@/core/store/appStore';
import { useTheme } from '@/core/theme/useTheme';
import { PressableScale } from '@/core/ui/PressableScale';

const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'tw', label: 'Twi', native: 'Twi' },
  { code: 'ee', label: 'Ewe', native: 'Eʋegbe' },
  { code: 'gaa', label: 'Ga', native: 'Gã' },
  { code: 'dag', label: 'Dagbani', native: 'Dagbani' },
  { code: 'ha', label: 'Hausa', native: 'Hausa' },
];

const PREFS = [
  { icon: Bell, label: 'Weather alerts' },
  { icon: Shield, label: 'Privacy policy' },
  { icon: HelpCircle, label: 'Help & support' },
];

export default function Settings() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const c = t.colors;
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const MODES: { key: ThemeMode; label: string }[] = [
    { key: 'system', label: 'System' },
    { key: 'light', label: 'Light' },
    { key: 'dark', label: 'Dark' },
  ];

  const card = {
    backgroundColor: c.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: t.dark ? 1 : 0,
    borderColor: c.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: t.dark ? 0 : 0.05,
    shadowRadius: 8,
    elevation: t.dark ? 0 : 2,
  } as const;

  const row = { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 } as const;
  const rowBorder = { borderBottomWidth: 1, borderBottomColor: c.border } as const;
  const sectionLabel = { color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13, marginLeft: 4 } as const;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24, gap: 20 }}>
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 26 }}>Settings</Text>

        <View style={{ gap: 10 }}>
          <Text style={sectionLabel}>Appearance</Text>
          <View style={{ flexDirection: 'row', backgroundColor: c.surface, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: c.border }}>
            {MODES.map((m) => {
              const active = themeMode === m.key;
              return (
                <PressableScale
                  key={m.key}
                  onPress={() => setThemeMode(m.key)}
                  scaleTo={0.97}
                  style={{ flex: 1, paddingVertical: 10, borderRadius: 9, backgroundColor: active ? c.primary : 'transparent', alignItems: 'center' }}
                >
                  <Text style={{ color: active ? c.onPrimary : c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 14 }}>{m.label}</Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={sectionLabel}>Language</Text>
          <View style={card}>
            {LANGUAGES.map((l, i) => {
              const active = language === l.code;
              return (
                <PressableScale key={l.code} onPress={() => setLanguage(l.code)} scaleTo={0.99}>
                  <View style={[row, i < LANGUAGES.length - 1 && rowBorder]}>
                    <Globe size={20} color={active ? c.info : c.textMuted} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{l.label}</Text>
                      {l.native !== l.label && <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{l.native}</Text>}
                    </View>
                    {active && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.info }} />}
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={sectionLabel}>Preferences</Text>
          <View style={card}>
            {PREFS.map((p, i) => {
              const Icon = p.icon;
              return (
                <PressableScale key={p.label} scaleTo={0.99}>
                  <View style={[row, i < PREFS.length - 1 && rowBorder]}>
                    <Icon size={20} color={c.textMuted} />
                    <Text style={{ flex: 1, color: c.text, fontFamily: 'Inter_500Medium', fontSize: 15 }}>{p.label}</Text>
                    <ChevronRight size={18} color={c.textFaint} />
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <PressableScale>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.dangerBg, borderRadius: 14, paddingVertical: 15 }}>
            <LogOut size={18} color={c.danger} />
            <Text style={{ color: c.danger, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>Sign out</Text>
          </View>
        </PressableScale>

        <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' }}>Crop Care v1.0.0</Text>
      </ScrollView>
    </View>
  );
}
