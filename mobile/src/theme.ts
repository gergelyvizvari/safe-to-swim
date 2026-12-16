// Design tokens from the approved design (Safe to Swim app design canvas).
export const colors = {
  ink: '#0E2230',
  muted: '#56697A',
  ground: '#EAF4F8',
  surface: '#FFFFFF',
  border: '#D3E6EE',
  hairline: '#EDF2F5',
  sea: '#0B6E99',
  seaDeep: '#04293F',
  seaMid: '#08506F',
  seaLight: '#0E79A3',
  foam: '#CFE9F5',
  aqua: '#9EE3FF',
  aquaMid: '#5CC6EE',
  tabIdle: '#A9D4E6',
  go: '#1F7A4D',
  caution: '#C27A12',
  danger: '#C2342A',
  dangerDeep: '#A3271F',
  unknown: '#56697A',
};

// Pin / badge colour per water type.
export const waterColor: Record<string, string> = { coastal: '#0B6E99', lake: '#1F7A4D', river: '#2A7F8C' };
export const waterTint: Record<string, string> = { coastal: '#E3F0F6', lake: '#DDF1E6', river: '#DDEFF1' };

export const levelColor: Record<string, string> = {
  good: colors.go,
  caution: colors.caution,
  danger: colors.danger,
  unknown: colors.unknown,
};

export const fonts = {
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_600SemiBold',
};

export const radius = { card: 18, tile: 16, pill: 999 };

export const cardShadow = {
  shadowColor: colors.seaMid,
  shadowOpacity: 0.07,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
};
