import * as ExpoLocation from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { locationDisplayName } from '../../../../shared/locationNames.js';
import { Icon } from '@/components/Icon';
import { OceanHeader } from '@/components/OceanHeader';
import { ScreenTitle } from '@/components/ScreenTitle';
import { searchLocations, Location } from '@/lib/api';
import { useAppState } from '@/lib/AppState';
import { cardShadow, colors, fonts } from '@/theme';

// Phase 3: search and nearby list. The native map with clustering comes in phase 4.
export default function MapScreen() {
  const { t, language, setLocationId } = useAppState();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'coastal' | 'lake'>('all');
  const [near, setNear] = useState<{ lat: number; lon: number } | null>(null);
  const [items, setItems] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      const params: Record<string, string | number> = { kind, limit: 40 };
      if (query.trim()) params.q = query.trim(); else params.featured = 'true';
      if (near && !query.trim()) { params.lat = near.lat; params.lon = near.lon; delete params.featured; }
      searchLocations(params, controller.signal).then(r => setItems(r.items)).catch(() => {}).finally(() => setLoading(false));
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, kind, near]);

  const locate = async () => {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const position = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced });
    setQuery('');
    setNear({ lat: position.coords.latitude, lon: position.coords.longitude });
  };

  const choose = (item: Location) => { setLocationId(item.id); router.navigate('/'); };
  const filters: [typeof kind, string][] = [['all', t('lake.all')], ['coastal', t('lake.coastal')], ['lake', t('lake.lake')]];

  return (
    <View style={styles.page}>
      <OceanHeader>
        <ScreenTitle title={t('locationPicker.title')} />
        <View style={styles.search}>
          <Icon name="search" size={18} color={colors.muted} />
          <TextInput value={query} onChangeText={setQuery} placeholder={t('locationPicker.searchPlaceholder')} placeholderTextColor={colors.muted}
            style={styles.input} accessibilityLabel={t('locationPicker.searchLabel')} autoCorrect={false} returnKeyType="search" />
        </View>
        <View style={styles.filters}>
          {filters.map(([key, label]) => (
            <Pressable key={key} onPress={() => setKind(key)} style={[styles.chip, kind === key && styles.chipOn]} accessibilityState={{ selected: kind === key }}>
              <Text style={[styles.chipText, kind === key && styles.chipTextOn]}>{label}</Text>
            </Pressable>
          ))}
          <Pressable onPress={locate} style={[styles.chip, styles.locate]} accessibilityLabel={t('locationPicker.useLocation')}>
            <Icon name="locate" size={18} color={colors.aqua} />
          </Pressable>
        </View>
      </OceanHeader>
      {loading && !items.length ? <ActivityIndicator style={{ marginTop: 24 }} color={colors.sea} /> : null}
      <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={styles.list}
        ListEmptyComponent={loading ? undefined : <Text style={styles.empty}>{t('locationPicker.empty')}</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => choose(item)} style={styles.item} accessibilityRole="button">
            <View style={[styles.kind, { backgroundColor: item.waterType === 'lake' ? '#DDF1E6' : '#E3F0F6' }]}>
              <Icon name={item.waterType === 'lake' ? 'now' : 'now'} size={18} color={item.waterType === 'lake' ? colors.go : colors.sea} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>{locationDisplayName(item, language)}</Text>
              <Text style={styles.area} numberOfLines={1}>{[item.area, item.nation].filter(Boolean).join(' · ')}</Text>
            </View>
            <Icon name="chevronRight" size={16} color={colors.muted} />
          </Pressable>
        )} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.ground },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, marginTop: 14, borderRadius: 14, backgroundColor: '#FFFFFF' },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.ink, paddingVertical: 10 },
  filters: { flexDirection: 'row', gap: 6, marginTop: 10 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', justifyContent: 'center' },
  chipOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: '#FFFFFF' },
  chipTextOn: { color: colors.seaDeep },
  locate: { marginLeft: 'auto', paddingHorizontal: 10 },
  list: { paddingHorizontal: 16, paddingBottom: 120, gap: 8 },
  empty: { fontFamily: fonts.body, color: colors.muted, textAlign: 'center', marginTop: 24 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, ...cardShadow },
  kind: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  area: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
});
