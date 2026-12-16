import Svg, { Circle, Path } from 'react-native-svg';

// Stroke icons from the approved design (same paths as the design canvas).
const PATHS: Record<string, (color: string) => React.ReactNode> = {
  now: c => (<><Path d="M2 12c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1" stroke={c} /><Path d="M2 17c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1" stroke={c} /><Circle cx="12" cy="6" r="2.5" stroke={c} /></>),
  forecast: c => <Path d="M3 20h18M6 16V9M11 16V5M16 16v-6M21 16v-3" stroke={c} />,
  map: c => (<><Path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" stroke={c} /><Path d="M9 4v14M15 6v14" stroke={c} /></>),
  star: c => <Path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" stroke={c} />,
  settings: c => (<><Circle cx="12" cy="12" r="3" stroke={c} /><Path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke={c} /></>),
  pin: c => (<><Path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" stroke={c} /><Circle cx="12" cy="10" r="2.5" stroke={c} /></>),
  chevronDown: c => <Path d="M6 9l6 6 6-6" stroke={c} />,
  chevronRight: c => <Path d="M9 6l6 6-6 6" stroke={c} />,
  clock: c => (<><Circle cx="12" cy="12" r="9" stroke={c} /><Path d="M12 7v5l3 2" stroke={c} /></>),
  arrowUp: c => <Path d="M12 19V5M6 11l6-6 6 6" stroke={c} />,
  arrowDown: c => <Path d="M12 5v14M6 13l6 6 6-6" stroke={c} />,
  x: c => <Path d="M18 6L6 18M6 6l12 12" stroke={c} />,
  check: c => <Path d="M5 12l5 5L20 7" stroke={c} />,
  alert: c => (<><Path d="M12 3l10 18H2z" stroke={c} /><Path d="M12 10v4M12 17.5v.5" stroke={c} /></>),
  help: c => (<><Circle cx="12" cy="12" r="9" stroke={c} /><Path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.5v.5" stroke={c} /></>),
  search: c => (<><Circle cx="11" cy="11" r="7" stroke={c} /><Path d="M20 20l-4-4" stroke={c} /></>),
  locate: c => (<><Path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke={c} /><Circle cx="12" cy="12" r="6" stroke={c} /></>),
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, color = '#000', strokeWidth = 2, fill = 'none' }: { name: IconName; size?: number; color?: string; strokeWidth?: number; fill?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name](color)}
    </Svg>
  );
}

// shared/safety.js names its status icon with a platform-neutral key.
export const SAFETY_ICON: Record<string, IconName> = {
  'shield-alert': 'x',
  'alert-triangle': 'alert',
  'circle-help': 'help',
  check: 'check',
};
