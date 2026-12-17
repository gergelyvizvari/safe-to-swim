import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { isObservationStale } from '../../../shared/balaton.js';
import { balatonMessages } from '../../../shared/balatonMessages.js';
import { catalogueMessages } from '../../../shared/catalogueMessages.js';
import { formatStationWind } from '../../../shared/windUnits.js';
import { colors, fonts } from '../theme';
import { Card } from './Card';
import { Icon } from './Icon';

const ORDER = ['storm', 'quality', 'temperature', 'wind', 'windForecast', 'waveForecast'];

// Native version of the website's official-observations panel (ObservationsPanel.jsx): HungaroMet
// storm signals, measured water temperature and wind, NNGYK / Environment Agency water samples,
// forecast links. Used for every bound location, so the title must not name a single lake.
export function ObservationsCard({ state, language, locale, windPreference }: { state: any; language: string; locale: string; windPreference?: string }) {
  const copy: any = balatonMessages(language);
  if (!state.enabled) return null;
  const date = (value: string) => Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—';
  const items = [...state.items].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));

  return (
    <Card style={{ padding: 14, gap: 4 }}>
      <Text style={styles.title}>{(catalogueMessages(language) as any).title}</Text>
      {state.loading && !items.length ? <Text style={styles.note}>{copy.loading}</Text> : null}
      {state.error ? <Text style={styles.note}>{copy.unavailable}</Text> : null}
      {items.map((item: any, index: number) => {
        const stale = state.error || item.status === 'stale' || (item.format !== 'link' && item.publishedAt && isObservationStale(item.publishedAt, item.staleSeconds * 1000, state.now));
        return (
          <View key={`${item.type}:${item.targetId}`} style={[styles.item, index > 0 && styles.divider]}>
            <Text style={styles.eyebrow}>{item.provider} · {item.label}</Text>
            <Text style={styles.heading}>{item.measurementKind === 'measured' && item.type === 'temperature' ? copy.observedTemperature : copy[item.type] ?? item.type}</Text>
            {item.status === 'unavailable' ? <Text style={styles.body}>{copy.unavailable}</Text> : null}
            {item.status === 'unmatched' ? <Text style={styles.body}>{copy.unmatched}</Text> : null}
            {item.sample ? (
              <>
                {!item.sample.counts ? <Text style={[styles.value, item.sample.result === 'fail' && { color: colors.danger }]}>{copy[item.sample.result ?? 'unknown']}</Text> : null}
                <Text style={styles.body}>{item.sample.name} · {copy.sampled}: {item.sample.sampledOn ?? '—'}</Text>
                {item.sample.counts ? item.sample.counts.map((count: any) => (
                  <View key={count.key} style={styles.station}>
                    <Text style={styles.body}>{count.key === 'escherichiaColi' ? 'Escherichia coli' : 'Intestinal enterococci'}</Text>
                    <Text style={styles.stationValue}>{count.qualifier} {new Intl.NumberFormat(locale).format(count.value)} / 100 ml</Text>
                  </View>
                )) : null}
                <Text style={styles.note}>{copy.sampleNote}</Text>
              </>
            ) : null}
            {item.basins ? (
              <>
                <View style={styles.basins}>
                  {item.basins.map((basin: any) => {
                    const alert = !stale && basin.level > 0;
                    return (
                      <View key={basin.basin} style={[styles.basin, alert && styles.basinAlert]}>
                        <Text style={[styles.basinName, alert && { color: '#FFFFFF' }]}>{copy[basin.basin] ?? basin.basin}</Text>
                        <Text style={[styles.basinLevel, alert && { color: '#FFFFFF' }]}>{copy[Number.isInteger(basin.level) ? `level${basin.level}` : 'unknown']}</Text>
                      </View>
                    );
                  })}
                </View>
                <Text style={styles.note}>{copy.stormNote}</Text>
              </>
            ) : null}
            {item.stations ? item.stations.slice(0, 4).map((station: any) => (
              <View key={station.station} style={styles.station}>
                <Text style={styles.body}>{station.station}</Text>
                <Text style={styles.stationValue}>{item.type === 'temperature'
                  ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(station.temperature)} °C`
                  : `${formatStationWind(station.windKmh, locale, windPreference)} · ${copy.gusts}: ${formatStationWind(station.gustKmh, locale, windPreference)}`}</Text>
              </View>
            )) : null}
            {item.publishedAt && item.type !== 'quality' ? <Text style={styles.note}>{copy.published}: {date(item.publishedAt)}</Text> : null}
            {stale && item.status !== 'unavailable' && item.status !== 'unmatched' ? <Text style={[styles.note, { color: colors.caution }]}>{copy.stale}</Text> : null}
            {item.checkedAt ? <Text style={styles.note}>{copy.checked}: {date(item.checkedAt)}</Text> : null}
            <Pressable onPress={() => Linking.openURL(item.url)} style={styles.link} accessibilityRole="link">
              <Text style={styles.linkText}>{copy.open}</Text><Icon name="chevronRight" size={14} color={colors.sea} />
            </Pressable>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: 19, color: colors.ink, marginBottom: 4 },
  item: { paddingVertical: 10, gap: 4 },
  divider: { borderTopWidth: 1, borderTopColor: colors.hairline },
  eyebrow: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: colors.sea, textTransform: 'uppercase' },
  heading: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  value: { fontFamily: fonts.display, fontSize: 18, color: colors.go },
  body: { fontFamily: fonts.body, fontSize: 13, color: '#33495A', flexShrink: 1 },
  note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.muted },
  basins: { flexDirection: 'row', gap: 6, marginVertical: 4 },
  basin: { flex: 1, padding: 8, borderRadius: 10, backgroundColor: '#EDF4F7', gap: 2 },
  basinAlert: { backgroundColor: colors.caution },
  basinName: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  basinLevel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  station: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  stationValue: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32, alignSelf: 'flex-start' },
  linkText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.sea },
});
