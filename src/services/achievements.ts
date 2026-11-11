import { api } from './api';

export type Achievement = {
  title: string;
  description: string;
  icon: string; // emoji
  type: 'streak' | 'saving' | 'goal' | 'milestone';
  unlocked: boolean;
  unlockedAt: string | null;
  progress: string | null; // ex.: "2 de 4 semanas" (só nas bloqueadas)
};

export type AchievementsResult = {
  unlocked: number;
  total: number;
  items: Achievement[];
  /** Títulos desbloqueados nesta consulta (para o aviso no Início). */
  newlyUnlocked: string[];
};

export const achievementKeys = { all: ['achievements'] as const };

/** As 12 conquistas. A API avalia as regras a cada consulta e grava o que acabou de ser conquistado. */
export async function getAchievements(): Promise<AchievementsResult> {
  const { data } = await api.get<AchievementsResult>('/achievements');
  return data;
}
