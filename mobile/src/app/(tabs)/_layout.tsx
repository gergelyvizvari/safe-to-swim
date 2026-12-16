import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/TabBar';
import { useAppState } from '@/lib/AppState';

export default function TabsLayout() {
  const { t } = useAppState();
  return (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t('forecast.now') }} />
      <Tabs.Screen name="forecast" options={{ title: t('app.forecastTab') }} />
      <Tabs.Screen name="map" options={{ title: t('app.mapTab') }} />
      <Tabs.Screen name="favourites" options={{ title: t('favourites.title') }} />
      <Tabs.Screen name="settings" options={{ title: t('app.settings') }} />
    </Tabs>
  );
}
