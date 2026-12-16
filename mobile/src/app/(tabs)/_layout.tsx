import { Tabs } from 'expo-router/tabs';

import { TabBar } from '@/components/TabBar';
import { useAppState } from '@/lib/AppState';

export default function TabsLayout() {
  const { language } = useAppState();
  const hu = language === 'hu';
  return (
    <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: hu ? 'Most' : 'Now' }} />
      <Tabs.Screen name="forecast" options={{ title: hu ? 'Előrejelzés' : 'Forecast' }} />
      <Tabs.Screen name="map" options={{ title: hu ? 'Térkép' : 'Map' }} />
      <Tabs.Screen name="favourites" options={{ title: hu ? 'Kedvencek' : 'Favourites' }} />
      <Tabs.Screen name="settings" options={{ title: hu ? 'Beállítások' : 'Settings' }} />
    </Tabs>
  );
}
