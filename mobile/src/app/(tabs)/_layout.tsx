import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/TabBar';
import { useAppState } from '@/lib/AppState';
import { appString } from '@/lib/strings';

export default function TabsLayout() {
  const { language } = useAppState();
  return (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: appString(language, 'now') }} />
      <Tabs.Screen name="forecast" options={{ title: appString(language, 'forecast') }} />
      <Tabs.Screen name="map" options={{ title: appString(language, 'map') }} />
      <Tabs.Screen name="favourites" options={{ title: appString(language, 'favourites') }} />
      <Tabs.Screen name="settings" options={{ title: appString(language, 'settings') }} />
    </Tabs>
  );
}
