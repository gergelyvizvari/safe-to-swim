import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { locationDisplayName } from '../../../../shared/locationNames.js';
import { observedWaterTemperature } from '../../../../shared/observedWaterTemperature.js';
import { getSafety } from '../../../../shared/safety.js';
import { isInlandWater } from '../../../../shared/waterTypes.js';
import { findCalmestWindow } from '../../../../shared/swimOutlook.js';
import { balatonMessages } from '../../../../shared/balatonMessages.js';
import { classificationTone } from '../../../../shared/waterQuality.js';
import { formatWindValue, windUnit } from '../../../../shared/windUnits.js';
import { Card } from '@/components/Card';
import { placeLine } from '@/lib/format';
import { Icon, SAFETY_ICON } from '@/components/Icon';
import { ObservationsCard } from '@/components/ObservationsCard';
import { OceanHeader } from '@/components/OceanHeader';
import { useAppState } from '@/lib/AppState';
import { useConditions } from '@/lib/useConditions';
import { useLocationRecord } from '@/lib/useLocation';
import { useObservations } from '@/lib/useObservations';
import { useWeatherAlerts } from '@/lib/useWeatherAlerts';
import { colors, fonts, levelColor } from '@/theme';

const fmt = (value: number | null | undefined, locale: string, digits = 1) =>
  Number.isFinite(value) ? new Intl.NumberFormat(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value as number) : '—';

export default function NowScreen() {
  const { t, language, locale, locationId, isFavourite, toggleFavourite, windUnit: windPreference } = useAppState();
  const { location, error: locationError } = useLocationRecord(locationId);
  const { data, loading, refresh } = useConditions(location);
  const observations = useObservations(location);
  const weatherAlerts = useWeatherAlerts(location, language);
  const refreshAll = () => { refresh(); if (observations.enabled) observations.refresh(); };
  const [sheet, setSheet] = useState<null | 'tide' | 'quality'>(null);

  const safety: any = useMemo(() => (location && data ? getSafety(data.current, location, t, locale, { source: data.source, observations, weatherAlerts, now: observations.now, windUnit: windPreference ?? undefined }) : null), [location, data, t, locale, windPreference, observations, weatherAlerts]);
  const calm = useMemo(() => (location && data ? (findCalmestWindow as any)(data.forecast, location, { source: data.source, weatherAlerts }) : null), [location, data]);

  const measured: any = location && data && !Number.isFinite(data.current.seaTemperature) ? observedWaterTemperature(location, observations, observations.now) : null;
  const waterTemp = Number.isFinite(data?.current?.seaTemperature) ? data.current.seaTemperature : measured?.temperature;
  const tone = safety?.level ?? 'unknown';
  const tint = levelColor[tone] ?? colors.unknown;
  const classification = (location as any)?.classification ?? (location as any)?.waterQuality?.site?.classification;
  const qualityLabel = classification ? t(`waterQuality.classes.${classificationTone(classification)}`) : '—';
  const unit = windUnit(locale, windPreference ?? undefined);
  const tides = data?.tides;
  const nextTurn = tides?.events?.find((event: any) => Date.parse(event.time) > Date.now());
  const isSea = location && !isInlandWater(location) && location.marineModelSupported !== false;
  const time = data ? new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(data.current.time)) : '';

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 120 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={refreshAll} tintColor={colors.foam} />}>
      <OceanHeader tint={tone === 'danger' ? colors.dangerDeep : undefined}>
        <View style={styles.topRow}>
          <Pressable style={styles.locationPill} onPress={() => router.navigate('/map')} accessibilityRole="button" accessibilityLabel={location?.name ?? ''}>
            <Icon name="pin" size={18} color={colors.aqua} />
            <View style={{ flex: 1 }}>
              <Text style={styles.locationName} numberOfLines={2}>{location ? locationDisplayName(location, language) : '…'}</Text>
              <Text style={styles.locationArea} numberOfLines={2}>{placeLine(location?.area, location?.nation)}</Text>
            </View>
            <Icon name="chevronDown" size={16} color={colors.foam} />
          </Pressable>
          <Pressable style={styles.squareButton} onPress={() => location && toggleFavourite(location)} accessibilityRole="button"
            accessibilityLabel="Favourite" accessibilityState={{ selected: location ? isFavourite(location.id) : false }}>
            <Icon name="star" size={20} color="#FFFFFF" fill={location && isFavourite(location.id) ? '#FFFFFF' : 'none'} />
          </Pressable>
        </View>

        {loading || !safety ? (
          <View style={styles.loading}>{locationError ? <Text style={styles.heroText}>{t('safety.unavailableData')}</Text> : <ActivityIndicator color={colors.foam} />}</View>
        ) : (
          <View style={{ gap: 12, marginTop: 14 }}>
            <View style={styles.statusRow}>
              <View style={[styles.statusPill, { backgroundColor: tint, shadowColor: tint }]}>
                <Icon name={SAFETY_ICON[safety.icon] ?? 'help'} size={14} color="#FFFFFF" strokeWidth={2.6} />
                <Text style={styles.statusText}>{String(safety.eyebrow).toUpperCase()}</Text>
              </View>
              <Text style={styles.time}>{time}</Text>
            </View>
            <Text style={styles.heroTitle}>{safety.title}</Text>
            {safety.heroDescription ?? safety.description ? <Text style={styles.heroText}>{safety.heroDescription || safety.description}</Text> : null}
            <View style={styles.grid}>
              <Metric label={measured ? balatonMessages(language).observedTemperature : t('conditions.waterTemperature')} value={`${fmt(waterTemp, locale)} °C`} />
              <Metric label={t('safety.wave')} value={isSea ? `${fmt(data.current.waveHeight, locale)} m` : '—'} warn={tone === 'danger' && (data.current.waveHeight ?? 0) >= 1} />
              <Metric label={t('safety.gusts')} value={`${formatWindValue(data.current.gusts, locale, windPreference ?? undefined)} ${unit}`} warn={tone === 'danger' && (data.current.gusts ?? 0) >= 25} />
              <Metric label={t('waterQuality.annualShort')} value={qualityLabel} />
            </View>
          </View>
        )}
      </OceanHeader>

      {safety ? (
        <View style={styles.body}>
          <View style={styles.twoUp}>
            <Pressable style={{ flex: 1 }} onPress={() => router.navigate('/forecast')} accessibilityRole="button">
              <Card style={styles.smallCard}>
                <View style={styles.eyebrowRow}><Icon name="clock" size={16} color={colors.sea} /><Text style={styles.eyebrow}>{t('outlook.title').toUpperCase()}</Text></View>
                <Text style={styles.smallTitle}>{calm ? `${new Intl.DateTimeFormat(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(calm.start.time))}–${new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(calm.end.time))}` : '—'}</Text>
                <Text style={styles.smallText}>{calm ? t('outlook.reason', { wave: fmt(calm.wave, locale), gusts: `${formatWindValue(Math.ceil(calm.gusts), locale, windPreference ?? undefined)} ${unit}` }) : t('outlook.empty')}</Text>
              </Card>
            </Pressable>
            {isSea ? (
              <Pressable style={{ flex: 1 }} onPress={() => setSheet('tide')} accessibilityRole="button">
                <Card style={styles.smallCard}>
                  <View style={styles.eyebrowRow}><Icon name={tides?.trend === 'falling' ? 'arrowDown' : 'arrowUp'} size={16} color={colors.sea} /><Text style={styles.eyebrow}>{t('tide.eyebrow').toUpperCase()}</Text></View>
                  <Text style={styles.smallTitle}>{nextTurn ? `${t(`tide.${nextTurn.type}`)} ${new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(new Date(nextTurn.time))}` : t('tide.unavailable')}</Text>
                  <TideSpark series={tides?.series ?? []} />
                  <Text style={styles.smallText}>{t(`tide.${tides?.trend === 'unknown' ? 'unavailable' : tides?.trend ?? 'unavailable'}`)}</Text>
                </Card>
              </Pressable>
            ) : null}
          </View>

          <Card>
            <Row title={t('safety.wave')} sub={isSea ? `${fmt(data.current.waveHeight, locale)} m · ${fmt(data.current.wavePeriod, locale, 0)} s` : '—'} dot={tint} onPress={() => router.navigate('/forecast')} />
            <Row title={t('safety.gusts')} sub={`${formatWindValue(data.current.windSpeed, locale, windPreference ?? undefined)} / ${formatWindValue(data.current.gusts, locale, windPreference ?? undefined)} ${unit}`} dot={tint} onPress={() => router.navigate('/forecast')} />
            <Row title={t('waterQuality.shortTitle')} sub={qualityLabel} dot={colors.go} onPress={() => setSheet('quality')} last />
          </Card>
          <ObservationsCard state={observations} language={language} locale={locale} windPreference={windPreference ?? undefined} />
          <Text style={styles.disclaimer}>{t('disclaimer.important')} {t('disclaimer.text')}</Text>
        </View>
      ) : null}

      <Modal visible={sheet !== null} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSheet(null)} accessibilityLabel="Close" />
        <View style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={styles.sheetTitle}>{sheet === 'tide' ? t('tide.title') : t('waterQuality.shortTitle')}</Text>
          {sheet === 'tide'
            ? (tides?.events ?? []).slice(0, 4).map((event: any) => (
              <View key={event.time} style={styles.sheetRow}>
                <Text style={styles.sheetKey}>{t(`tide.${event.type}`)}</Text>
                <Text style={styles.sheetValue}>{new Intl.DateTimeFormat(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(event.time))}</Text>
              </View>))
            : <View style={styles.sheetRow}><Text style={styles.sheetKey}>{t('waterQuality.annualShort')}</Text><Text style={styles.sheetValue}>{qualityLabel}</Text></View>}
          <Text style={styles.sheetNote}>{sheet === 'tide' ? t('tide.note') : t('waterQuality.note')}</Text>
        </View>
      </Modal>
    </ScrollView>
  );
}

function Metric({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={[styles.metric, warn && styles.metricWarn]}>
      <Text style={[styles.metricLabel, warn && { color: '#FFE1DD' }]} numberOfLines={2}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

function Row({ title, sub, dot, onPress, last }: { title: string; sub: string; dot: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.row, !last && styles.rowBorder]} accessibilityRole="button">
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <View style={{ flex: 1 }}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.rowSub}>{sub}</Text></View>
      <Icon name="chevronRight" size={16} color={colors.muted} />
    </Pressable>
  );
}

function TideSpark({ series }: { series: { time: string; height: number }[] }) {
  const points = series.slice(0, 25);
  if (points.length < 2) return <View style={{ height: 34 }} />;
  const heights = points.map(p => p.height);
  const min = Math.min(...heights), max = Math.max(...heights);
  const x = (i: number) => (i / (points.length - 1)) * 150;
  const y = (h: number) => 30 - ((h - min) / (max - min || 1)) * 26;
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.height).toFixed(1)}`).join(' ');
  return (
    <Svg width="100%" height={34} viewBox="0 0 150 34" preserveAspectRatio="none" accessibilityLabel="Tide curve">
      <Defs><SvgGradient id="fill" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={colors.aquaMid} stopOpacity={0.55} /><Stop offset="1" stopColor={colors.aquaMid} stopOpacity={0} /></SvgGradient></Defs>
      <Path d={`${d} L150 34 L0 34 Z`} fill="url(#fill)" />
      <Path d={d} fill="none" stroke={colors.sea} strokeWidth={2} />
      <Line x1={0} y1={0} x2={0} y2={34} stroke={colors.seaDeep} strokeDasharray="2 2" />
      <Circle cx={2} cy={y(points[0].height)} r={3.5} fill={colors.seaDeep} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.ground },
  topRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  locationPill: { flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)' },
  locationName: { fontFamily: fonts.semibold, fontSize: 15, color: '#FFFFFF' },
  locationArea: { fontFamily: fonts.body, fontSize: 12, color: colors.foam },
  squareButton: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)' },
  loading: { height: 280, alignItems: 'center', justifyContent: 'center' },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  statusText: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.7, color: '#FFFFFF' },
  time: { fontFamily: fonts.body, fontSize: 13, color: colors.foam },
  heroTitle: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, color: '#FFFFFF' },
  heroText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: '#E3F3FA' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { width: '48.6%', paddingVertical: 9, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.11)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  metricWarn: { backgroundColor: 'rgba(194,52,42,0.30)', borderColor: 'rgba(255,140,130,0.45)' },
  metricLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.foam },
  metricValue: { fontFamily: fonts.display, fontSize: 22, color: '#FFFFFF', marginTop: 2 },
  body: { paddingHorizontal: 16, gap: 12 },
  twoUp: { flexDirection: 'row', gap: 10 },
  smallCard: { padding: 12, gap: 5, minHeight: 128 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.5, color: colors.sea, flexShrink: 1 },
  smallTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  smallText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.muted },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  rowSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  disclaimer: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, marginHorizontal: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(14,34,48,0.38)' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 40, gap: 6 },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#C9D5DC', marginBottom: 8 },
  sheetTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.ink, marginBottom: 6 },
  sheetRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.hairline },
  sheetKey: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  sheetValue: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  sheetNote: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: 8 },
});
