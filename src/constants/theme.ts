import type { TextStyle } from 'react-native';

// Redesign "Noite" (docs/redesign/README.md no repositório sextouia-api).
// Tokens semânticos: uma versão clara no futuro só precisa trocar os valores.
export const theme = {
  bg: '#0C0C0E', // fundo do app
  sf: '#161619', // superfície (cards, tab bar)
  sf2: '#212126', // superfície 2 (inputs, tiles, trilhas)
  ink: '#F5F4EF', // texto principal
  mut: '#9D9CA6', // texto secundário
  ln: '#2A2A31', // bordas e divisores
  ac: '#D4FF3A', // acento (botão primário, FAB, barras de meta)
  acInk: '#0C0C0E', // texto sobre o acento
  acTx: '#D4FF3A', // acento usado como texto ou link
  hero: '#D4FF3A', // card de destaque (saldo, meta, conquistas)
  heroInk: '#0C0C0E',
  heroMut: 'rgba(12,12,14,0.62)',
  heroBar: '#0C0C0E',
  heroTrack: 'rgba(12,12,14,0.13)',
  pos: '#5BE49B', // receitas, sucesso
  neg: '#FF7A66', // erro, estouro, apagar
  ai: '#B9A2FF', // cor da IA
  aiInk: '#0C0C0E',
  aiBg: 'rgba(185,162,255,0.13)',
  warn: '#FFB547', // pendências, alertas
  warnBg: 'rgba(255,181,71,0.12)',
} as const;

export const radius = 22; // cards
export const radiusHero = 28; // cards de destaque
export const radiusInput = 16;
export const pill = 999;

// No React Native cada peso é uma família própria, então usamos fontFamily em vez de fontWeight.
// As fontes são carregadas no _layout raiz.
export const fonts = {
  display: 'SpaceGrotesk_700Bold', // títulos e valores
  displayMedium: 'SpaceGrotesk_500Medium',
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

/** Título ou valor em Space Grotesk, com o letter-spacing do redesign (−0,035em). */
export function display(size: number, lineHeight?: number): TextStyle {
  return {
    fontFamily: fonts.display,
    fontSize: size,
    letterSpacing: -0.035 * size,
    ...(lineHeight ? { lineHeight } : null),
    color: theme.ink,
  };
}
