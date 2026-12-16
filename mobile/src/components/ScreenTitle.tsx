import { StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../theme';

export function ScreenTitle({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontFamily: fonts.body, fontSize: 13, color: colors.foam },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: '#FFFFFF', marginTop: 2 },
});
