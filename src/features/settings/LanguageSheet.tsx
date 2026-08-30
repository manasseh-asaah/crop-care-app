import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/core/theme/useTheme';
import { ListRow, Pill, Sheet } from '@/core/ui';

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
  const t = useTheme();
  const { t: tx } = useTranslation();

  return (
    <Sheet visible={visible} onClose={onClose} title={tx('settings.language')}>
      <View style={{ paddingHorizontal: t.spacing.xs, paddingBottom: t.spacing.sm }}>
        {languages.map((l) => {
          const active = l.code === current;
          const available = l.available !== false;
          return (
            <View key={l.code} style={{ opacity: available ? 1 : 0.55 }}>
              <ListRow
                label={l.label}
                subtitle={l.native && l.native !== l.label ? l.native : undefined}
                chevron={false}
                trailing={
                  !available ? (
                    <Pill label={tx('languages.soon')} />
                  ) : active ? (
                    <Check size={20} color={t.colors.primary} />
                  ) : undefined
                }
                onPress={
                  available
                    ? () => {
                        onSelect(l.code);
                        onClose();
                      }
                    : undefined
                }
              />
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}
