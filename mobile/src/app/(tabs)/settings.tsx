import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LANGUAGES } from '../../../../shared/i18n.js';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { OceanHeader } from '@/components/OceanHeader';
import { ScreenTitle } from '@/components/ScreenTitle';
import { useAppState } from '@/lib/AppState';
import { appString } from '@/lib/strings';
import { colors, fonts } from '@/theme';

export default function SettingsScreen() {
  const { t, language, setLanguage, windUnit, setWindUnit } = useAppState();
  const [showLanguages, setShowLanguages] = useState(false);
  const current = (LANGUAGES as { code: string; label: string }[]).find(l => l.code === language);
  const units: [null | 'km/h' | 'mph', string][] = [[null, t('units.auto')], ['km/h', 'km/h'], ['mph', 'mph']];

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 120 }}>
      <OceanHeader><ScreenTitle title={appString(language, 'settings')} /></OceanHeader>
      <View style={styles.body}>
        <Card>
          <Pressable style={styles.row} onPress={() => setShowLanguages(v => !v)} accessibilityRole="button">
            <Text style={styles.key}>{appString(language, 'language')}</Text>
            <Text style={styles.value}>{current?.label} · {LANGUAGES.length}</Text>
            <Icon name={showLanguages ? 'chevronDown' : 'chevronRight'} size={16} color={colors.muted} />
          </Pressable>
          {showLanguages ? (LANGUAGES as { code: string; label: string }[]).map(l => (
            <Pressable key={l.code} style={styles.option} onPress={() => { setLanguage(l.code); setShowLanguages(false); }} accessibilityState={{ selected: l.code === language }}>
              <Text style={[styles.optionText, l.code === language && { fontFamily: fonts.semibold, color: colors.sea }]}>{l.label}</Text>
            </Pressable>
          )) : null}
        </Card>
        <Card style={{ padding: 14, gap: 10 }}>
          <Text style={styles.key}>{t('units.title')}</Text>
          <View style={styles.segment}>
            {units.map(([key, label]) => (
              <Pressable key={label} onPress={() => setWindUnit(key as any)} style={[styles.segmentItem, windUnit === key && styles.segmentOn]} accessibilityState={{ selected: windUnit === key }}>
                <Text style={styles.segmentText} numberOfLines={1}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
        <Card>
          <Pressable style={styles.row} onPress={() => Linking.openURL('https://safe-to-swim.vercel.app')} accessibilityRole="link">
            <Text style={styles.key}>{appString(language, 'website')}</Text><Icon name="chevronRight" size={16} color={colors.muted} />
          </Pressable>
        </Card>
        <Text style={styles.note}>{t('disclaimer.important')} {t('disclaimer.text')} {t('disclaimer.data')}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.ground },
  body: { paddingHorizontal: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingHorizontal: 14 },
  key: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
  value: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  option: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: colors.hairline },
  optionText: { fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  segment: { flexDirection: 'row', gap: 2, padding: 3, borderRadius: 10, backgroundColor: '#E3EAEE' },
  segmentItem: { flex: 1, minHeight: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: '#FFFFFF' },
  segmentText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted, marginHorizontal: 4 },
});
