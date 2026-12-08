import type { AchievementsResult } from '@/services/achievements';

/**
 * Fração do texto de progresso da API: "2 de 4 semanas" → 0,5; "R$ 310 de R$ 500" → 0,62.
 * Textos sem "X de Y" (ex.: "3 sem categoria") não têm barra.
 */
export function progressFraction(progress: string | null): number | null {
  if (!progress) return null;
  const match = /^(?:R\$\s*)?([\d.,]+)\s+de\s+(?:R\$\s*)?([\d.,]+)/.exec(progress.trim());
  if (!match) return null;
  const toNumber = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'));
  const done = toNumber(match[1]);
  const total = toNumber(match[2]);
  if (!(total > 0) || Number.isNaN(done)) return null;
  return Math.min(Math.max(done / total, 0), 1);
}

/**
 * Já leu alguma análise da IA? A API conta as dicas lidas na conquista "Conselheiro"
 * (progresso "N de 10 dicas"); abrir uma análise marca as 3 dicas do lote como lidas.
 */
export function hasReadAnalysis(achievements: AchievementsResult | undefined): boolean {
  if (!achievements) return false;
  const advisor = achievements.items.find((a) => a.title === 'Conselheiro');
  if (!advisor) return false;
  return advisor.unlocked || (progressFraction(advisor.progress) ?? 0) > 0;
}
