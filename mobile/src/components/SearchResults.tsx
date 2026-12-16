import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { locationDisplayName } from '../../../shared/locationNames.js';
import { cardShadow, colors, fonts, waterColor, waterTint } from '../theme';
import type { Location } from '../lib/api';
import { placeLine } from '../lib/format';
import { Icon } from './Icon';

export function SearchResults({ items, loading, empty, language, onChoose, bottomInset = 120, header }: {
  items: Location[]; loading: boolean; empty: string; language: string; onChoose: (item: Location) => void; bottomInset?: number; header?: React.ReactElement | null;
}) {
  if (loading && !items.length && !header) return <ActivityIndicator style={{ marginTop: 24 }} color={colors.sea} />;
  return (
    <FlatList data={items} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.list, { paddingBottom: bottomInset }]}
      ListHeaderComponent={header ?? undefined}
      ListEmptyComponent={header ? undefined : <Text style={styles.empty}>{empty}</Text>}
      renderItem={({ item }) => (
        <Pressable onPress={() => onChoose(item)} style={styles.item} accessibilityRole="button">
          <View style={[styles.kind, { backgroundColor: waterTint[item.waterType ?? 'coastal'] ?? waterTint.coastal }]}>
            <Icon name="now" size={18} color={waterColor[item.waterType ?? 'coastal'] ?? colors.sea} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={2}>{locationDisplayName(item, language)}</Text>
            <Text style={styles.area} numberOfLines={2}>{placeLine(item?.area, item?.nation)}</Text>
          </View>
          <Icon name="chevronRight" size={16} color={colors.muted} />
        </Pressable>
      )} />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  empty: { fontFamily: fonts.body, color: colors.muted, textAlign: 'center', marginTop: 24 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, ...cardShadow },
  kind: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  area: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
});
