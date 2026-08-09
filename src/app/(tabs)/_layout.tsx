import { Tabs } from 'expo-router';
import { BarChart3, Clock, House, type LucideIcon, ScanLine } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/core/hooks/useReducedMotion';
import { useTheme } from '@/core/theme/useTheme';
import { DrawerProvider } from '@/features/drawer/DrawerContext';
import { FoldDrawer } from '@/features/drawer/FoldDrawer';

// A tab is a quarter of the screen. Rather than let a long label wrap into the
// icon or be clipped mid-word, keep the first word, which in both English and
// Twi is the part that identifies the tab.
function label(full: string) {
  const first = full.trim().split(/\s+/)[0];
  return first.length > 12 ? `${first.slice(0, 11)}…` : first;
}

function TabIcon({ Icon, color, focused }: { Icon: LucideIcon; color: string; focused: boolean }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      v.setValue(focused ? 1 : 0);
      return;
    }
    Animated.spring(v, { toValue: focused ? 1 : 0, useNativeDriver: true, friction: 6, tension: 150 }).start();
  }, [focused, v, reduced]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -2] });
  return (
    <Animated.View style={{ transform: [{ scale }, { translateY }] }}>
      <Icon color={color} size={24} />
    </Animated.View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const c = t.colors;
  const { t: tr } = useTranslation();

  return (
    <DrawerProvider>
      <FoldDrawer>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: c.primary,
            tabBarInactiveTintColor: c.textFaint,
            tabBarStyle: {
              backgroundColor: c.surface,
              borderTopColor: c.border,
              borderTopWidth: 1,
              height: 60 + insets.bottom,
              paddingTop: 8,
              paddingBottom: insets.bottom + 6,
            },
            // Twi tab labels run long ("Insights" becomes "Nhumu a Wɔde Di
            // Dwuma"), so a label is allowed one line and is clipped rather
            // than wrapping into the icon above it.
            tabBarLabelStyle: { fontSize: 11, fontFamily: 'Inter_500Medium' },
            tabBarLabelPosition: 'below-icon',
            tabBarItemStyle: { paddingHorizontal: 2 },
          }}
        >
          <Tabs.Screen name="home" options={{ title: tr('tabs.home'), tabBarLabel: label(tr('tabs.home')), tabBarIcon: ({ color, focused }) => <TabIcon Icon={House} color={color} focused={focused} /> }} />
          <Tabs.Screen name="scan" options={{ title: tr('tabs.scan'), tabBarLabel: label(tr('tabs.scan')), tabBarStyle: { display: 'none' }, tabBarIcon: ({ color, focused }) => <TabIcon Icon={ScanLine} color={color} focused={focused} /> }} />
          <Tabs.Screen name="insights" options={{ title: tr('tabs.insights'), tabBarLabel: label(tr('tabs.insights')), tabBarIcon: ({ color, focused }) => <TabIcon Icon={BarChart3} color={color} focused={focused} /> }} />
          <Tabs.Screen name="history" options={{ title: tr('tabs.history'), tabBarLabel: label(tr('tabs.history')), tabBarIcon: ({ color, focused }) => <TabIcon Icon={Clock} color={color} focused={focused} /> }} />
        </Tabs>
      </FoldDrawer>
    </DrawerProvider>
  );
}
