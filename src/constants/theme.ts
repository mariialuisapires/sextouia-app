// Tokens visuais de docs/prototipo_sextouia.html.
export const colors = {
  primary: '#2E86AB',
  primaryDark: '#1A5276',
  primaryLight: '#E8F4F8',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  green: '#10B981',
  greenBg: '#D1FAE5',
  red: '#EF4444',
  redBg: '#FEE2E2',
  orange: '#F59E0B',
  orangeBg: '#FEF3C7',
  purple: '#8B5CF6',
  purpleBg: '#EDE9FE',
  pink: '#EC4899',
  pinkBg: '#FCE7F3',
  yellow: '#FCD34D', // o "IA" do logo
} as const;

export const radius = 14;
export const radiusSm = 10;

// Inter (carregada no _layout raiz). No React Native cada peso é uma família própria,
// então usamos fontFamily em vez de fontWeight.
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;
