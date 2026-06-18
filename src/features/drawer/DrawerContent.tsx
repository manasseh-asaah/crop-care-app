import { ChevronRight, HelpCircle, Info, LogOut, User } from 'lucide-react-native';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore, type ThemeMode } from '@/core/store/appStore';
import { useTheme } from '@/core/theme/useTheme';
import { PressableScale } from '@/core/ui/PressableScale';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'tw', label: 'Twi' },
  { code: 'ee', label: 'Ewe' },
  { code: 'gaa', label: 'Ga' },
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

  const panelW = width * 0.74;
  const sectionLabel = { color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 10 } as const;
  const card = { backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: 'hidden' as const };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        style={{ width: panelW }}
        contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24, paddingLeft: 20, paddingRight: 16, gap: 24 }}
        showsVerticalScrollIndicator={false}
      >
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

        {/* language */}
        <View>
          <Text style={sectionLabel}>Language</Text>
          <View style={card}>
            {LANGUAGES.map((l, i) => {
              const active = language === l.code;
              return (
                <PressableScale key={l.code} onPress={() => setLanguage(l.code)} scaleTo={0.99}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, paddingHorizontal: 14, borderBottomWidth: i < LANGUAGES.length - 1 ? 1 : 0, borderBottomColor: c.border }}>
                    <Text style={{ flex: 1, color: c.text, fontFamily: active ? 'Inter_600SemiBold' : 'Inter_400Regular', fontSize: 15 }}>{l.label}</Text>
                    {active && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.primary }} />}
                  </View>
                </PressableScale>
              );
            })}
          </View>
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

        <PressableScale style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.dangerBg, borderRadius: 14, paddingVertical: 14 }}>
          <LogOut size={18} color={c.danger} />
          <Text style={{ color: c.danger, fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>Sign out</Text>
        </PressableScale>

        <Text style={{ color: c.textFaint, fontFamily: 'Inter_400Regular', fontSize: 12 }}>Crop Care v1.0.0</Text>
      </ScrollView>
    </View>
  );
}
