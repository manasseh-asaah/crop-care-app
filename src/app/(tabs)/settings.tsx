import { Bell, ChevronRight, Globe, HelpCircle, LogOut, Shield } from 'lucide-react-native';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppStore } from '@/core/store/appStore';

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
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 24, gap: 20 }}>
        <Text style={{ color: '#111827', fontFamily: 'Inter_700Bold', fontSize: 26 }}>Settings</Text>

        <View style={{ gap: 10 }}>
          <Text style={sectionLabel}>Language</Text>
          <View style={card}>
            {LANGUAGES.map((l, i) => {
              const active = language === l.code;
              return (
                <Pressable key={l.code} onPress={() => setLanguage(l.code)}>
                  <View style={[row, i < LANGUAGES.length - 1 && rowBorder]}>
                    <Globe size={20} color={active ? '#2563EB' : '#6B7280'} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#111827', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>{l.label}</Text>
                      {l.native !== l.label && <Text style={{ color: '#9CA3AF', fontFamily: 'Inter_400Regular', fontSize: 13 }}>{l.native}</Text>}
                    </View>
                    {active && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#2563EB' }} />}
                  </View>
                </Pressable>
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
                <Pressable key={p.label}>
                  <View style={[row, i < PREFS.length - 1 && rowBorder]}>
                    <Icon size={20} color="#6B7280" />
                    <Text style={{ flex: 1, color: '#111827', fontFamily: 'Inter_500Medium', fontSize: 15 }}>{p.label}</Text>
                    <ChevronRight size={18} color="#9CA3AF" />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FEF2F2', borderRadius: 14, paddingVertical: 15 }}>
            <LogOut size={18} color="#DC2626" />
            <Text style={{ color: '#DC2626', fontFamily: 'Inter_600SemiBold', fontSize: 15 }}>Sign out</Text>
          </View>
        </Pressable>

        <Text style={{ color: '#9CA3AF', fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' }}>Crop Care v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const card = {
  backgroundColor: '#FFFFFF',
  borderRadius: 16,
  paddingHorizontal: 16,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 8,
  elevation: 2,
} as const;

const row = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 14,
  paddingVertical: 14,
} as const;

const rowBorder = {
  borderBottomWidth: 1,
  borderBottomColor: '#F1F5F9',
} as const;

const sectionLabel = {
  color: '#6B7280',
  fontFamily: 'Inter_600SemiBold',
  fontSize: 13,
  marginLeft: 4,
} as const;
