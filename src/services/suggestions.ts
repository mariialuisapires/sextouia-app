import { api } from './api';

export type SuggestionType = 'tip' | 'alert' | 'insight' | 'weeklySummary';

export type SuggestionItem = { id: string; type: SuggestionType; title: string; text: string };

/** A análise da semana: destaque (card do Dashboard), insight e 3 dicas. */
export type SuggestionBatch = {
  weekStart: string;
  weekEnd: string;
  generatedAt: string;
  confidence: number; // 0 a 1
  headline: SuggestionItem;
  insight: SuggestionItem;
  tips: SuggestionItem[];
  useful: boolean | null;
};

export const suggestionKeys = {
  all: ['suggestions'] as const,
  current: ['suggestions', 'current'] as const,
};

/** Análise da semana atual, ou null se ainda não foi gerada (a API responde 204). */
export async function getCurrentSuggestion(): Promise<SuggestionBatch | null> {
  const response = await api.get<SuggestionBatch | ''>('/suggestions/current');
  return response.status === 204 || !response.data ? null : response.data;
}

/** Gera uma nova análise com a IA (ou com as regras, se a IA não estiver disponível). */
export async function generateSuggestion(): Promise<SuggestionBatch> {
  const { data } = await api.post<SuggestionBatch>('/suggestions/generate', null, { timeout: 60000 });
  return data;
}

/** Útil / não útil: vale para a análise inteira. */
export async function sendSuggestionFeedback(id: string, useful: boolean): Promise<void> {
  await api.patch(`/suggestions/${id}/feedback`, { useful });
}

/** A pessoa abriu a análise: marca como lida (conta para a conquista "Conselheiro"). */
export async function markSuggestionRead(id: string): Promise<void> {
  await api.post(`/suggestions/${id}/read`);
}
