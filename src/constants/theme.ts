import type { TextStyle } from 'react-native';

// Tokens semânticos dos dois temas (docs/redesign/README.md no repositório sextouia-api).
// "Noite" é o redesign original; "Dia" é a versão clara, com as mesmas chaves.
// As telas não importam um tema fixo: usam useTheme() / makeStyles() de src/contexts/theme.tsx.

export type Theme = {
  bg: string; // fundo do app
  sf: string; // superfície (cards, tab bar)
  sf2: string; // superfície 2 (inputs, tiles, trilhas)
  ink: string; // texto principal
  mut: string; // texto secundário
  ln: string; // bordas e divisores
  ac: string; // acento como preenchimento (botão primário, FAB, barras de meta)
  acInk: string; // texto sobre o acento
  acTx: string; // acento usado como texto ou link
  hero: string; // card de destaque (saldo, meta, conquistas)
  heroInk: string;
  heroMut: string;
  heroBar: string;
  heroTrack: string;
  pos: string; // receitas, sucesso
  posBg: string; // fundo suave de receita (origem escolhida)
  neg: string; // erro, estouro, apagar
  ai: string; // cor da IA
  aiInk: string; // texto sobre a cor da IA
  aiBg: string;
  warn: string; // pendências, alertas
  warnBg: string;
  placeholder: string; // texto de exemplo nos campos
  shadow: string; // cor da sombra (tab bar, toast, toggle)
  knob: string; // bolinha do Toggle
  statusBar: 'light' | 'dark'; // cor do texto da barra de status
};

export const darkTheme: Theme = {
  bg: '#0C0C0E',
  sf: '#161619',
  sf2: '#212126',
  ink: '#F5F4EF',
  mut: '#9D9CA6',
  ln: '#2A2A31',
  ac: '#D4FF3A',
  acInk: '#0C0C0E',
  acTx: '#D4FF3A',
  hero: '#D4FF3A',
  heroInk: '#0C0C0E',
  heroMut: 'rgba(12,12,14,0.62)',
  heroBar: '#0C0C0E',
  heroTrack: 'rgba(12,12,14,0.13)',
  pos: '#5BE49B',
  posBg: 'rgba(91,228,155,0.13)',
  neg: '#FF7A66',
  ai: '#B9A2FF',
  aiInk: '#0C0C0E',
  aiBg: 'rgba(185,162,255,0.13)',
  warn: '#FFB547',
  warnBg: 'rgba(255,181,71,0.12)',
  placeholder: 'rgba(157,156,166,0.45)',
  shadow: '#000000',
  knob: '#FFFFFF',
  statusBar: 'light',
};

// Dia: fundo off-white quente (o "ink" do Noite), texto grafite. O lima continua como preenchimento,
// mas como texto vira um verde-oliva escuro (lima sobre branco não tem contraste).
export const lightTheme: Theme = {
  bg: '#F6F5F0',
  sf: '#FFFFFF',
  sf2: '#EDECE6',
  ink: '#0C0C0E',
  mut: '#5F5E68',
  ln: '#E0DFD8',
  ac: '#D4FF3A',
  acInk: '#0C0C0E',
  acTx: '#4A6600',
  hero: '#D4FF3A',
  heroInk: '#0C0C0E',
  heroMut: 'rgba(12,12,14,0.62)',
  heroBar: '#0C0C0E',
  heroTrack: 'rgba(12,12,14,0.13)',
  pos: '#13804B',
  posBg: 'rgba(19,128,75,0.10)',
  neg: '#D23F2A',
  ai: '#6E4FD6',
  aiInk: '#FFFFFF',
  aiBg: 'rgba(110,79,214,0.10)',
  warn: '#A66300',
  warnBg: 'rgba(255,181,71,0.18)',
  placeholder: 'rgba(95,94,104,0.45)',
  shadow: '#3A3833',
  knob: '#FFFFFF',
  statusBar: 'dark',
};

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

/** Título ou valor em Space Grotesk, com o letter-spacing do redesign (−0,035em). A cor vem de quem usa. */
export function display(size: number, lineHeight?: number): TextStyle {
  return {
    fontFamily: fonts.display,
    fontSize: size,
    letterSpacing: -0.035 * size,
    ...(lineHeight ? { lineHeight } : null),
  };
}
