import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../theme/useTheme';

interface Props {
  children: ReactNode;
  scroll?: boolean;
}

export function Screen({ children, scroll }: Props) {
  const t = useTheme();
  const padding = { padding: t.spacing.xl, gap: t.spacing.lg };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.colors.bg }}>
      {scroll ? (
        <ScrollView contentContainerStyle={padding} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, padding]}>{children}</View>
      )}
    </SafeAreaView>
  );
}
