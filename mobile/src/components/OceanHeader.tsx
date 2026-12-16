import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '../theme';

// Deep-ocean header band with a wavy lower edge that melts into the page background.
export function OceanHeader({ children, tint }: { children: ReactNode; tint?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View>
      <LinearGradient colors={[colors.seaDeep, colors.seaMid, colors.seaLight]} locations={[0, 0.58, 1]} style={StyleSheet.absoluteFill} />
      <Svg width="100%" height={260} viewBox="0 0 390 260" preserveAspectRatio="none" style={styles.texture} pointerEvents="none">
        <Path d="M-10 110C40 98 80 122 130 110S220 98 270 110S350 122 400 108" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth={1.5} />
        <Path d="M-10 180C40 168 80 192 130 180S220 168 270 180S350 192 400 178" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={1.5} />
        <Circle cx={342} cy={200} r={3} fill="rgba(255,255,255,0.35)" />
        <Circle cx={356} cy={176} r={2} fill="rgba(255,255,255,0.3)" />
        <Circle cx={331} cy={158} r={1.5} fill="rgba(255,255,255,0.3)" />
      </Svg>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 16 }}>{children}</View>
      <Svg width="100%" height={44} viewBox="0 0 390 44" preserveAspectRatio="none" style={styles.edge}>
        {tint ? <Path d="M0 12C40 2 80 2 120 12S200 22 240 12S330 0 390 10V44H0Z" fill={tint} opacity={0.35} /> : null}
        <Path d="M0 22C50 12 95 32 145 22S235 10 285 22S355 30 390 20V44H0Z" fill="rgba(255,255,255,0.16)" />
        <Path d="M0 32C45 24 95 40 150 32S250 24 300 33S362 38 390 31V44H0Z" fill={colors.ground} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  texture: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.6 },
  edge: { marginTop: 8 },
});
