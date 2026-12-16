import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import { Icon } from './Icon';

export type NonBathingWater = { id: string; name: string; reason: string; source: string; latitude: number; longitude: number; nation: string };

// A known water that is not a designated bathing site: warning style, never a quality colour.
export function NotDesignatedNotice({ water, t, showSource = true }: { water: NonBathingWater; t: (key: string, v?: Record<string, string>) => string; showSource?: boolean }) {
  const host = water.source.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Icon name="alert" size={18} color={colors.caution} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.title}>{t('explorer.notDesignatedTitle', { name: water.name })}</Text>
        <Text style={styles.body}>{t(`explorer.notDesignated.${water.reason}`)}</Text>
        {showSource && host ? (
          <Pressable onPress={() => Linking.openURL(water.source)} accessibilityRole="link">
            <Text style={styles.link}>{t('webcam.source', { name: host })}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 14, backgroundColor: '#FFF4E2', borderWidth: 1, borderColor: '#F1D3A1' },
  title: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: '#33495A' },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.sea },
});
