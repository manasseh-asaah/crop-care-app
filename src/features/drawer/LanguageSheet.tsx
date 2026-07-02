import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import { PressableScale } from '@/core/ui/PressableScale';

export interface LangOption {
  code: string;
  label: string;
  native?: string;
  available?: boolean;
}

interface Props {
  visible: boolean;
  languages: LangOption[];
  current: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}

export function LanguageSheet({ visible, languages, current, onSelect, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} onPress={onClose} />
      <View
        style={{
          backgroundColor: c.surface,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          paddingBottom: insets.bottom + 12,
          maxHeight: '70%',
        }}
      >
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c.border, marginTop: 10, marginBottom: 8 }} />
        <Text style={{ color: c.text, fontFamily: 'Inter_700Bold', fontSize: 18, paddingHorizontal: 20, paddingBottom: 6 }}>{tx('drawer.language')}</Text>
        <ScrollView showsVerticalScrollIndicator={false}>
          {languages.map((l) => {
            const active = l.code === current;
            const available = l.available !== false;
            return (
              <PressableScale
                key={l.code}
                scaleTo={0.99}
                disabled={!available}
                onPress={() => {
                  onSelect(l.code);
                  onClose();
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 20, opacity: available ? 1 : 0.5 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.text, fontFamily: active ? 'Inter_600SemiBold' : 'Inter_400Regular', fontSize: 16 }}>{l.label}</Text>
                    {l.native && l.native !== l.label && (
                      <Text style={{ color: c.textMuted, fontFamily: 'Inter_400Regular', fontSize: 13 }}>{l.native}</Text>
                    )}
                  </View>
                  {!available && (
                    <View style={{ backgroundColor: c.surfaceAlt, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                      <Text style={{ color: c.textMuted, fontFamily: 'Inter_600SemiBold', fontSize: 11 }}>{tx('languages.soon')}</Text>
                    </View>
                  )}
                  {active && <Check size={20} color={c.primary} />}
                </View>
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}
