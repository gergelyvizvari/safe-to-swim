import type { BottomTabBarProps } from 'expo-router/tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { colors, fonts } from '../theme';
import { Icon, IconName } from './Icon';

const ICONS: Record<string, IconName> = { index: 'now', forecast: 'forecast', map: 'map', favourites: 'star', settings: 'settings' };

// Floating deep-blue pill: the active tab shows icon + label in an aqua capsule, others icon only.
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View style={styles.bar}>
        <LinearGradient colors={['#0A4F70', '#05314A']} style={StyleSheet.absoluteFill} />
        <Svg width="100%" height={62} viewBox="0 0 380 62" preserveAspectRatio="none" style={styles.wave} pointerEvents="none">
          <Path d="M0 48C30 40 60 56 95 48S160 40 190 48S255 56 285 48S350 40 380 47V62H0Z" fill="rgba(110,200,235,0.18)" />
        </Svg>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const label = (descriptors[route.key].options.title ?? route.name) as string;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable key={route.key} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }}
              accessibilityLabel={label} style={[styles.item, focused && styles.active]}>
              {focused ? <LinearGradient colors={[colors.aqua, colors.aquaMid]} style={[StyleSheet.absoluteFill, styles.capsule]} /> : null}
              <Icon name={ICONS[route.name] ?? 'now'} size={focused ? 20 : 22} color={focused ? colors.seaDeep : colors.tabIdle} strokeWidth={focused ? 2.2 : 2} />
              {focused ? <Text style={styles.label} numberOfLines={1}>{label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14, bottom: 0 },
  bar: { height: 62, borderRadius: 31, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 2, overflow: 'hidden',
    shadowColor: '#04293F', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  wave: { position: 'absolute', left: 0, bottom: 0 },
  item: { flex: 1, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  active: { flex: 1.9 },
  capsule: { borderRadius: 23 },
  label: { fontFamily: fonts.bold, fontSize: 13, color: colors.seaDeep },
});
