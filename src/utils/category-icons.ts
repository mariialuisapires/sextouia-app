// O banco guarda o nome do ícone (categories.icon); o protótipo mostra emojis.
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

export const UNCATEGORIZED_EMOJI = '❔';

export function categoryEmoji(icon: string | undefined | null): string {
  if (!icon) return UNCATEGORIZED_EMOJI;
  // Padrão: nome de ícone ("utensils"). Personalizada: o próprio emoji ("🏋️").
  return EMOJI_BY_ICON[icon] ?? (/^[a-z0-9-]+$/i.test(icon) ? '🏷️' : icon);
}

/** Fundo claro a partir da cor da categoria ("#EF4444" → "#EF44441F", ~12% de opacidade). */
export function categoryBackground(color: string | undefined | null): string {
  return color && /^#[0-9A-Fa-f]{6}$/.test(color) ? `${color}1F` : '#E2E8F0';
}
