// Bottom sheet: one spring, one radius, a drag handle so it reads as
// dismissible before anyone touches it.

import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme/useTheme';
import { Text } from './Text';

interface Props {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function Sheet({ visible, onClose, title, children }: Props) {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const c = t.colors;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={title}
      />
      <View
        style={{
          backgroundColor: c.surface,
          borderTopLeftRadius: t.radius.sheet,
          borderTopRightRadius: t.radius.sheet,
          paddingBottom: insets.bottom + t.spacing.md,
          maxHeight: '72%',
          ...t.elevation,
        }}
      >
        <View
          style={{
            alignSelf: 'center',
            width: 40,
            height: 4,
            borderRadius: 2,
            backgroundColor: c.border,
            marginTop: t.spacing.md,
            marginBottom: t.spacing.sm,
          }}
        />
        <Text variant="heading" style={{ paddingHorizontal: t.spacing.gutter, paddingBottom: t.spacing.sm }}>
          {title}
        </Text>
        <ScrollView showsVerticalScrollIndicator={false}>{children}</ScrollView>
      </View>
    </Modal>
  );
}
