// Five slots, the scan raised in the middle. The active tab is marked by a
// solid icon rather than by scaling one: outline-to-filled is what every app a
// farmer already uses does, and it survives reduced motion for free.

import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/core/theme/useTheme';
import {
  HistoryIcon,
  HomeIcon,
  InsightsIcon,
  ScanIcon,
  SpraysIcon,
  Text,
  type TabIconProps,
} from '@/core/ui';

type IconComponent = (p: TabIconProps) => React.JSX.Element;

const ICONS: Record<string, IconComponent> = {
  home: HomeIcon,
  history: HistoryIcon,
  sprays: SpraysIcon,
  insights: InsightsIcon,
};

// Left of the scan button, then right of it.
const LEFT = ['home', 'history'];
const RIGHT = ['sprays', 'insights'];

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const c = t.colors;
  const { t: tx } = useTranslation();

  function slot(name: string) {
    const index = state.routes.findIndex((r) => r.name === name);
    if (index === -1) return null;
    const focused = state.index === index;
    const Icon = ICONS[name];
    const label = tx(`tabs.${name}`);

    return (
      <Pressable
        key={name}
        accessibilityRole="button"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        onPress={() => {
          // react-navigation's own event, so a screen already on top can use
          // useScrollToTop and send its list back to the beginning.
          const event = navigation.emit({
            type: 'tabPress',
            target: state.routes[index].key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigation.navigate(state.routes[index].name);
        }}
        style={{
          flex: 1,
          minHeight: t.hit.action,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          paddingHorizontal: 2,
        }}
      >
        <Icon size={24} color={focused ? c.primary : c.textFaint} filled={focused} cut={c.surface} />
        <Text variant="caption" color={focused ? c.primaryText : c.textFaint} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        backgroundColor: c.surface,
        borderTopWidth: 1,
        borderTopColor: c.border,
        paddingTop: t.spacing.sm,
        paddingBottom: insets.bottom + t.spacing.sm,
        paddingHorizontal: t.spacing.xs,
      }}
    >
      {LEFT.map(slot)}

      <View style={{ flex: 1, alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tx('a11y.scanLeaf')}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/scan');
          }}
          style={{
            width: 60,
            height: 60,
            borderRadius: t.radius.pill,
            backgroundColor: c.primary,
            alignItems: 'center',
            justifyContent: 'center',
            // Lifted clear of the bar: the one action the whole app exists for.
            marginTop: -28,
            borderWidth: 4,
            borderColor: c.surface,
            ...t.elevation,
          }}
        >
          <ScanIcon size={26} color={c.onPrimary} />
        </Pressable>
      </View>

      {RIGHT.map(slot)}
    </View>
  );
}
