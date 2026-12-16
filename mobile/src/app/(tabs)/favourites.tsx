import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { placeLine } from '@/lib/format';
import { locationDisplayName } from '../../../../shared/locationNames.js';
import { Icon } from '@/components/Icon';
import { OceanHeader } from '@/components/OceanHeader';
import { ScreenTitle } from '@/components/ScreenTitle';
import { useAppState } from '@/lib/AppState';
import { cardShadow, colors, fonts } from '@/theme';

export default function FavouritesScreen() {
  const { t, language, favourites, setLocationId } = useAppState();
  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 120 }}>
      <OceanHeader><ScreenTitle title={t('favourites.title')} /></OceanHeader>
      <View style={styles.body}>
        {favourites.length === 0 ? <Text style={styles.empty}>{t('favourites.empty')}</Text> : null}
        {favourites.map(item => (
          <Pressable key={item.id} style={styles.item} onPress={() => { setLocationId(item.id); router.navigate('/'); }} accessibilityRole="button">
            <View style={styles.stripe} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{locationDisplayName(item, language)}</Text>
              <Text style={styles.area}>{placeLine(item?.area, item?.nation)}</Text>
            </View>
            <Icon name="chevronRight" size={16} color={colors.muted} />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.ground },
  body: { paddingHorizontal: 16, gap: 10 },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 12, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, ...cardShadow },
  stripe: { width: 6, alignSelf: 'stretch', borderRadius: 3, backgroundColor: colors.sea },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  area: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
});
