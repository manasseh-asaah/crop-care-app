import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { TabBar } from '@/features/navigation/TabBar';
import { useBackContract } from '@/features/navigation/useBackContract';

export default function TabsLayout() {
  const { t: tr } = useTranslation();
  useBackContract(tr('common.pressBackAgain'));

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="home" options={{ title: tr('tabs.home') }} />
      <Tabs.Screen name="history" options={{ title: tr('tabs.history') }} />
      <Tabs.Screen name="sprays" options={{ title: tr('tabs.sprays') }} />
      <Tabs.Screen name="insights" options={{ title: tr('tabs.insights') }} />
    </Tabs>
  );
}
