import * as ExpoLocation from 'expo-location';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type Supercluster from 'supercluster';

import { locationDisplayName } from '../../../../shared/locationNames.js';
import { placeLine } from '@/lib/format';
import { NON_BATHING_WATERS, findNonBathingWaters } from '../../../../shared/nonBathingWaters.js';
import { Icon } from '@/components/Icon';
import { NonBathingWater, NotDesignatedNotice } from '@/components/NotDesignatedNotice';
import { SearchResults } from '@/components/SearchResults';
import { searchLocations, Location } from '@/lib/api';
import { useAppState } from '@/lib/AppState';
import { Kind, loadMapIndex, MapItem } from '@/lib/mapCatalogue';
import { cardShadow, colors, fonts, waterColor } from '@/theme';

const EUROPE: Region = { latitude: 50.5, longitude: 10, latitudeDelta: 30, longitudeDelta: 34 };
const zoomFor = (region: Region) => Math.max(0, Math.min(20, Math.round(Math.log2(360 / region.longitudeDelta))));

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { t, language, setLocationId } = useAppState();
  const mapRef = useRef<MapView>(null);
  const [index, setIndex] = useState<Supercluster<MapItem> | null>(null);
  const [failed, setFailed] = useState(false);
  const [region, setRegion] = useState<Region>(EUROPE);
  const [kind, setKind] = useState<Kind>('all');
  const [selected, setSelected] = useState<MapItem | null>(null);
  const [water, setWater] = useState<NonBathingWater | null>(null);
  // The tap that picks a search result also reaches the map once the list closes; ignore it.
  const chosenAt = useRef(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Location[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => { loadMapIndex(kind).then(setIndex).catch(() => setFailed(true)); }, [kind]);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      searchLocations({ q: query.trim(), kind, limit: 40 }, controller.signal).then(r => setResults(r.items)).catch(() => {}).finally(() => setSearching(false));
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, kind]);

  const clusters = useMemo(() => {
    if (!index) return [];
    const west = region.longitude - region.longitudeDelta / 2, east = region.longitude + region.longitudeDelta / 2;
    const south = region.latitude - region.latitudeDelta / 2, north = region.latitude + region.latitudeDelta / 2;
    return index.getClusters([west, south, east, north], zoomFor(region)).slice(0, 300);
  }, [index, region]);

  const focus = useCallback((latitude: number, longitude: number, delta = 0.08) => {
    mapRef.current?.animateToRegion({ latitude, longitude, latitudeDelta: delta, longitudeDelta: delta }, 450);
  }, []);

  // Known non-bathing waters get warning pins on the map and a notice in search, like on the website.
  const waters = (kind === 'all' || kind === 'lake' || kind === 'river' ? NON_BATHING_WATERS : []) as NonBathingWater[];
  const matchingWaters = (query.trim() ? findNonBathingWaters(query) : []) as NonBathingWater[];

  const openLocation = (id: string) => { setLocationId(id); router.navigate('/'); };
  const chooseResult = (item: Location) => {
    chosenAt.current = Date.now();
    Keyboard.dismiss(); setQuery(''); setWater(null);
    setSelected({ id: item.id, name: item.name, area: item.area, nation: item.nation, latitude: item.latitude, longitude: item.longitude, waterType: item.waterType });
    focus(item.latitude, item.longitude);
  };

  const locate = async () => {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const position = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced });
    focus(position.coords.latitude, position.coords.longitude, 0.6);
  };

  const filters: [Kind, string][] = [['all', t('lake.all')], ['coastal', t('lake.coastal')], ['lake', t('lake.lake')], ['river', t('lake.river')]];

  return (
    <View style={styles.page}>
      <MapView ref={mapRef} style={StyleSheet.absoluteFill} initialRegion={EUROPE} onRegionChangeComplete={setRegion}
        showsUserLocation rotateEnabled={false} pitchEnabled={false} onPress={() => { if (Date.now() - chosenAt.current < 800) return; setSelected(null); setWater(null); }}>
        {clusters.map(feature => {
          const [longitude, latitude] = feature.geometry.coordinates;
          const props: any = feature.properties;
          if (props.cluster) {
            const size = props.point_count > 500 ? 54 : props.point_count > 50 ? 46 : 38;
            return (
              <Marker key={`c${props.cluster_id}`} coordinate={{ latitude, longitude }} tracksViewChanges={false}
                onPress={() => index && focus(latitude, longitude, region.longitudeDelta / 4)}>
                <View style={[styles.cluster, { width: size, height: size, borderRadius: size / 2 }]}>
                  <Text style={styles.clusterText}>{props.point_count_abbreviated}</Text>
                </View>
              </Marker>
            );
          }
          const item = props as MapItem;
          const active = selected?.id === item.id;
          return (
            <Marker key={item.id} coordinate={{ latitude, longitude }} tracksViewChanges={false} onPress={e => { e.stopPropagation(); setWater(null); setSelected(item); }}
              accessibilityLabel={item.name}>
              <View style={[styles.pin, { backgroundColor: waterColor[item.waterType ?? 'coastal'] ?? colors.sea }, active && styles.pinActive]} />
            </Marker>
          );
        })}
        {waters.map(w => (
          <Marker key={w.id} coordinate={{ latitude: w.latitude, longitude: w.longitude }} tracksViewChanges={false} accessibilityLabel={w.name}
            onPress={e => { e.stopPropagation(); setSelected(null); setWater(w); }}>
            <View style={[styles.warnPin, water?.id === w.id && styles.pinActive]}><Text style={styles.warnText}>!</Text></View>
          </Marker>
        ))}
      </MapView>

      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.search}>
          <Icon name="search" size={18} color={colors.muted} />
          <TextInput value={query} onChangeText={setQuery} placeholder={t('locationPicker.searchPlaceholder')} placeholderTextColor={colors.muted}
            style={styles.input} accessibilityLabel={t('locationPicker.searchLabel')} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
        </View>
        <View style={styles.filters}>
          {filters.map(([key, label]) => (
            <Pressable key={key} onPress={() => setKind(key)} style={[styles.chip, kind === key && styles.chipOn]} accessibilityState={{ selected: kind === key }}>
              <Text style={[styles.chipText, kind === key && styles.chipTextOn]}>{label}</Text>
            </Pressable>
          ))}
          <Pressable onPress={locate} style={[styles.chip, styles.locate]} accessibilityLabel={t('locationPicker.useLocation')}>
            <Icon name="locate" size={18} color={colors.sea} />
          </Pressable>
        </View>
      </View>

      {query.trim() ? (
        <View style={[styles.results, { top: insets.top + 118 }]}>
          <SearchResults items={results} loading={searching} empty={t('locationPicker.empty')} language={language} onChoose={chooseResult}
            header={matchingWaters.length ? <View style={{ gap: 8, marginBottom: 8 }}>{matchingWaters.map(w => <NotDesignatedNotice key={w.id} water={w} t={t} />)}</View> : null} />
        </View>
      ) : null}

      {!index && !failed ? <View style={styles.loading}><ActivityIndicator color={colors.sea} /><Text style={styles.loadingText}>{t('locationPicker.mapLoading')}</Text></View> : null}

      {water && !query.trim() ? (
        <View style={styles.preview}><NotDesignatedNotice water={water} t={t} /></View>
      ) : null}

      {selected && !query.trim() ? (
        <View style={styles.preview}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.previewName} numberOfLines={2}>{locationDisplayName(selected, language)}</Text>
              <Text style={styles.previewArea} numberOfLines={2}>{placeLine(selected?.area, selected?.nation)}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: waterColor[selected.waterType ?? 'coastal'] ?? colors.sea }]}>
              <Text style={styles.badgeText}>{t(`lake.${selected.waterType ?? 'coastal'}`)}</Text>
            </View>
          </View>
          <Pressable style={styles.open} onPress={() => openLocation(selected.id)} accessibilityRole="button">
            <Text style={styles.openText}>{t('locationPicker.selectMapLocation')}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#CFE6F1' },
  top: { position: 'absolute', left: 16, right: 16, top: 0, gap: 10 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#FFFFFF', ...cardShadow, shadowOpacity: 0.14 },
  input: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.ink, paddingVertical: 10 },
  filters: { flexDirection: 'row', gap: 6 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 99, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#C9D5DC', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  chipTextOn: { color: '#FFFFFF' },
  locate: { marginLeft: 'auto', paddingHorizontal: 10 },
  results: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.ground, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  loading: { position: 'absolute', alignSelf: 'center', top: '45%', flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 99, ...cardShadow },
  loadingText: { fontFamily: fonts.medium, fontSize: 13, color: colors.ink },
  cluster: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sea, borderWidth: 3, borderColor: '#FFFFFF' },
  clusterText: { fontFamily: fonts.bold, fontSize: 13, color: '#FFFFFF' },
  pin: { width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: '#FFFFFF' },
  warnPin: { width: 24, height: 24, borderRadius: 12, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: colors.caution, alignItems: 'center', justifyContent: 'center' },
  warnText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF', lineHeight: 14 },
  pinActive: { width: 26, height: 26, borderRadius: 13, borderColor: colors.seaDeep },
  preview: { position: 'absolute', left: 12, right: 12, bottom: 110, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 14, gap: 12, ...cardShadow, shadowOpacity: 0.18 },
  previewName: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  previewArea: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  badgeText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF' },
  open: { minHeight: 46, borderRadius: 12, backgroundColor: colors.sea, alignItems: 'center', justifyContent: 'center' },
  openText: { fontFamily: fonts.semibold, fontSize: 15, color: '#FFFFFF' },
});
