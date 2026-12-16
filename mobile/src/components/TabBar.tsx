import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { colors, fonts } from '../theme';
import { Icon, IconName } from './Icon';

const ICONS: Record<string, IconName> = { index: 'now', forecast: 'forecast', map: 'map', favourites: 'star', settings: 'settings' };
const SPRING = { damping: 18, stiffness: 190, mass: 0.8 };

function TabItem({ label, icon, focused, onPress }: { label: string; icon: IconName; focused: boolean; onPress: () => void }) {
  const progress = useSharedValue(focused ? 1 : 0);
  useEffect(() => { progress.value = withSpring(focused ? 1 : 0, SPRING); }, [focused, progress]);

  // The active tab widens and its aqua capsule and label grow in, so switching tabs
  // reads as the capsule flowing from one tab to the next.
  const itemStyle = useAnimatedStyle(() => ({ flex: 1 + 0.9 * progress.value }));
  const capsuleStyle = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ scaleX: interpolate(progress.value, [0, 1], [0.6, 1]) }] }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: progress.value, maxWidth: interpolate(progress.value, [0, 1], [0, 140]), marginLeft: interpolate(progress.value, [0, 1], [0, 6]) }));

  return (
    <Animated.View style={[styles.item, itemStyle]}>
      <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={label} style={styles.press}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.capsule, capsuleStyle]} pointerEvents="none">
          <LinearGradient colors={[colors.aqua, colors.aquaMid]} style={[StyleSheet.absoluteFill, styles.capsule]} />
        </Animated.View>
        <Icon name={icon} size={focused ? 20 : 22} color={focused ? colors.seaDeep : colors.tabIdle} strokeWidth={focused ? 2.2 : 2} />
        <Animated.Text style={[styles.label, labelStyle]} numberOfLines={1}>{label}</Animated.Text>
      </Pressable>
    </Animated.View>
  );
}

// Floating deep-blue pill over a soft fade, so scrolled content never shows below it.
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 12);
  return (
    <View style={[styles.wrap, { paddingBottom: bottom }]} pointerEvents="box-none">
      <LinearGradient colors={['rgba(234,244,248,0)', colors.ground, colors.ground]} locations={[0, 0.45, 1]} style={[styles.fade, { height: 62 + bottom + 28 }]} pointerEvents="none" />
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
            if (!focused && !event.defaultPrevented) {
              Haptics.selectionAsync().catch(() => {});
              navigateToTab(route.key);
            }
          };
          return <TabItem key={route.key} label={label} icon={ICONS[route.name] ?? 'now'} focused={focused} onPress={onPress} />;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: { height: 62, borderRadius: 31, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 2, overflow: 'hidden',
    shadowColor: '#04293F', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  wave: { position: 'absolute', left: 0, bottom: 0 },
  item: { height: 46 },
  press: { flex: 1, borderRadius: 23, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', overflow: 'hidden' },
  capsule: { borderRadius: 23 },
  label: { fontFamily: fonts.bold, fontSize: 13, color: colors.seaDeep },
});
