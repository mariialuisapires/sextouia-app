import { theme } from '@/constants/theme';

// O banco guarda o nome do ícone (categories.icon); o app mostra emojis.
const EMOJI_BY_ICON: Record<string, string> = {
  utensils: '🍔', // Alimentação
  car: '🚌', // Transporte
  home: '🏠', // Moradia
  heart: '💊', // Saúde
  book: '📚', // Educação
  gamepad: '🎬', // Lazer
  shirt: '👕', // Vestuário
  repeat: '📱', // Assinaturas
  'paw-print': '🐾', // Pets
  'trending-up': '📈', // Investimentos
  wallet: '💼', // Salário
  briefcase: '💰', // Freelance
  tag: '🏷️', // Outros
};

// Cores do redesign "Noite" para as 13 categorias padrão. Ficam no app (e não no banco) para não
// precisar recriar o banco; as categorias personalizadas continuam com a cor que a pessoa escolheu.
const COLOR_BY_ICON: Record<string, string> = {
  utensils: '#FF7A59',
  car: '#F5B83D',
  home: '#5B8CFF',
  heart: '#3CCB8F',
  book: '#9B7BFF',
  gamepad: '#FF5FA2',
  shirt: '#FF9F43',
  repeat: '#7C83FF',
  'paw-print': '#C07CFF',
  'trending-up': '#2FBF8F',
  wallet: '#3BA6FF',
  briefcase: '#8F7BFF',
  tag: '#9AA0A6',
};

export const UNCATEGORIZED_EMOJI = '❔';

type CategoryLike = { icon: string; color: string; isDefault?: boolean } | null | undefined;

export function categoryEmoji(icon: string | undefined | null): string {
  if (!icon) return UNCATEGORIZED_EMOJI;
  // Padrão: nome de ícone ("utensils"). Personalizada: o próprio emoji ("🏋️").
  return EMOJI_BY_ICON[icon] ?? (/^[a-z0-9-]+$/i.test(icon) ? '🏷️' : icon);
}

/** Cor da categoria: a do redesign para as padrão, a gravada para as personalizadas. */
export function categoryColor(category: CategoryLike): string | null {
  if (!category) return null;
  if (category.isDefault !== false && COLOR_BY_ICON[category.icon]) return COLOR_BY_ICON[category.icon];
  return category.color;
}

/** Fundo do ícone: a cor da categoria com 18% de opacidade ("#FF7A59" → "#FF7A592E"). Sem categoria: sf2. */
export function categoryBackground(color: string | undefined | null): string {
  return color && /^#[0-9A-Fa-f]{6}$/.test(color) ? `${color}2E` : theme.sf2;
}
