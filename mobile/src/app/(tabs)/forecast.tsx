import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { locationDisplayName } from '../../../../shared/locationNames.js';
import { getSafety } from '../../../../shared/safety.js';
import { isInlandWater } from '../../../../shared/waterTypes.js';
import { formatWindValue, windUnit } from '../../../../shared/windUnits.js';
import { Card } from '@/components/Card';
import { OceanHeader } from '@/components/OceanHeader';
import { ScreenTitle } from '@/components/ScreenTitle';
import { useAppState } from '@/lib/AppState';
import { useConditions } from '@/lib/useConditions';
import { useLocationRecord } from '@/lib/useLocation';
import { colors, fonts, levelColor } from '@/theme';

export default function ForecastScreen() {
  const { t, language, locale, locationId, windUnit: pref } = useAppState();
  const { location } = useLocationRecord(locationId);
  const { data } = useConditions(location);
  const [day, setDay] = useState(0);

  const days = useMemo(() => {
    if (!data || !location) return [];
    const groups = new Map<string, any[]>();
    for (const hour of data.forecast) {
      if (Date.parse(hour.time) < Date.now() - 3600000) continue;
      const key = new Date(hour.time).toDateString();
      groups.set(key, [...(groups.get(key) ?? []), { ...hour, safety: getSafety(hour, location, t, locale, { source: data.source, isNow: false }) }]);
    }
    // Late in the evening today has no daytime hours left; start from the next day then.
    const daytime = (hours: any[]) => hours.some(h => { const hr = new Date(h.time).getHours(); return hr >= 6 && hr < 21 && Date.parse(h.time) >= Date.now() - 3600000; });
    return [...groups.values()].filter(daytime).slice(0, 3);
  }, [data, location, t, locale]);

  const hours = (days[day] ?? []).filter(h => { const hr = new Date(h.time).getHours(); return hr >= 6 && hr <= 21; });
  const unit = windUnit(locale, pref ?? undefined);
  // Lakes have no wave model, so their bars show gusts instead.
  const lake = isInlandWater(location) || location?.marineModelSupported === false;
  const barHeight = (h: any) => 12 + Math.min(1, lake ? (h.gusts ?? 0) / 40 : (h.waveHeight ?? 0) / 2.2) * 60;
  const dayLabel = (hoursOfDay: any[]) => new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(new Date(hoursOfDay[0].time));

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 120 }}>
      <OceanHeader>
        <ScreenTitle eyebrow={location ? locationDisplayName(location, language) : undefined} title={t('forecast.title')} />
        <View style={styles.tabs} accessibilityRole="tablist">
          {days.map((hoursOfDay, index) => (
            <Pressable key={index} onPress={() => setDay(index)} style={[styles.tab, day === index && styles.tabActive]} accessibilityRole="tab" accessibilityState={{ selected: day === index }}>
              <Text style={[styles.tabText, day === index && styles.tabTextActive]} numberOfLines={1}>{dayLabel(hoursOfDay)}</Text>
            </Pressable>
          ))}
        </View>
      </OceanHeader>
      <View style={styles.body}>
        <Card style={{ padding: 14, gap: 10 }}>
          <View style={styles.bars}>
            {hours.map(h => (
              <View key={h.time} style={[styles.bar, { height: barHeight(h), backgroundColor: levelColor[h.safety.level] ?? colors.unknown }]} />
            ))}
          </View>
          <View style={styles.axis}>{['06', '10', '14', '18', '21'].map(l => <Text key={l} style={styles.axisText}>{l}</Text>)}</View>
          <Text style={styles.axisText}>↕ {lake ? t('safety.gusts') : t('safety.wave')}</Text>
        </Card>
        <Card>
          {hours.filter((_, i) => i % 2 === 0).map((h, i, list) => (
            <View key={h.time} style={[styles.row, i < list.length - 1 && styles.rowBorder]}>
              <Text style={styles.hour}>{new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(h.time))}</Text>
              <View style={styles.status}>
                <View style={styles.statusLine}><View style={[styles.dot, { backgroundColor: levelColor[h.safety.level] ?? colors.unknown }]} /><Text style={styles.statusText}>{t(`decision.levels.${h.safety.level}`)}</Text></View>
                <Text style={styles.statusDetail}>{h.safety.title}</Text>
              </View>
              <Text style={styles.value}>{Number.isFinite(h.waveHeight) ? `${h.waveHeight.toFixed(1)} m` : '—'}</Text>
              <Text style={styles.value}>{`${formatWindValue(h.gusts, locale, pref ?? undefined)} ${unit}`}</Text>
            </View>
          ))}
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.ground },
  tabs: { flexDirection: 'row', gap: 4, padding: 4, marginTop: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  tab: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: '#FFFFFF' },
  tabText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.foam, textTransform: 'capitalize' },
  tabTextActive: { color: colors.seaDeep },
  body: { paddingHorizontal: 16, gap: 14 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 72 },
  bar: { flex: 1, borderTopLeftRadius: 4, borderTopRightRadius: 4, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  axisText: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  hour: { width: 50, fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  status: { flex: 1, gap: 2, paddingVertical: 8 },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDetail: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.muted },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink, flexShrink: 1 },
  value: { width: 70, textAlign: 'right', fontFamily: fonts.body, fontSize: 13, color: '#33495A' },
});
