import { IMAGES, type ImageKey } from './generated/images';

export type ThemeId = 'weihrauch' | 'blattgold' | 'perlmutt' | 'rose';

export type Theme = {
  id: ThemeId;
  name: string;
  light: boolean;
  bg: string;
  bg2: string;
  acc: string;
  glow: string;
  ink: string;
  mute: string;
  faint: string;
  glass: string;
  line: string;
  onAcc: string;
  img: Record<ImageKey, number>;
};

const img = (id: ThemeId) => IMAGES[id];

const dark = (ink: string) => ({ mute: `${ink}99`, faint: `${ink}55`, glass: 'rgba(255,255,255,0.07)', line: 'rgba(255,255,255,0.13)' });

export const THEMES: Record<ThemeId, Theme> = {
  weihrauch: { id: 'weihrauch', name: 'Weihrauch & Bronze', light: false, bg: '#100c09', bg2: '#2d2016', acc: '#b98552', glow: '#f2c290', ink: '#f1e4d2', onAcc: '#1e1208', ...dark('#f1e4d2'), img: img('weihrauch') },
  blattgold: { id: 'blattgold', name: 'Blattgold & Mitternacht', light: false, bg: '#060a17', bg2: '#17244c', acc: '#d4af6a', glow: '#ffe6b0', ink: '#f6ecd6', onAcc: '#1a1405', ...dark('#f6ecd6'), img: img('blattgold') },
  perlmutt: { id: 'perlmutt', name: 'Lumen · Silber', light: false, bg: '#0c0d12', bg2: '#22262f', acc: '#d9dee8', glow: '#ffffff', ink: '#f1f3f8', onAcc: '#0c0d12', ...dark('#f1f3f8'), img: img('perlmutt') },
  rose: { id: 'rose', name: 'Elfenbein & Rosé-Gold', light: true, bg: '#f1e9e1', bg2: '#fbf6f0', acc: '#b5835a', glow: '#cf9a6c', ink: '#2a1d14', onAcc: '#fffaf4', mute: '#2a1d1499', faint: '#2a1d1450', glass: 'rgba(255,255,255,0.5)', line: 'rgba(60,40,20,0.13)', img: img('rose') },
};

export const THEME_ORDER: ThemeId[] = ['perlmutt', 'weihrauch', 'blattgold', 'rose'];

export const FONT = {
  display: 'InstrumentSerif_400Regular',
  serif: 'InstrumentSerif_400Regular',
  serifBold: 'InstrumentSerif_400Regular_Italic',
  sans: 'Geist_400Regular',
  sansMedium: 'Geist_500Medium',
  sansBold: 'Geist_600SemiBold',
};

/** Lumen Glass: Kapsel-Glas mit Lichtkante oben. */
export const GLASS = {
  fillTop: 'rgba(255,255,255,0.20)',
  fillBottom: 'rgba(255,255,255,0.06)',
  edge: 'rgba(255,255,255,0.42)',
  edgeLight: 'rgba(60,40,20,0.10)',
};

export const SPRING = { damping: 18, stiffness: 180, mass: 1 };
