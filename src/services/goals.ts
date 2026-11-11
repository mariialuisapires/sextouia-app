import { api } from './api';

export type GoalStatus = 'active' | 'completed' | 'cancelled';

export type Goal = {
  id: string;
  title: string;
  description: string | null;
  targetAmount: number;
  currentAmount: number;
  remaining: number;
  percent: number;
  deadline: string | null; // "AAAA-MM-DD"
  emoji: string;
  status: GoalStatus;
  createdAt: string;
  completedAt: string | null;
  /** Semanas até o prazo, contando a atual. Null sem prazo, prazo vencido ou meta não ativa. */
  weeksLeft: number | null;
  /** Quanto guardar por semana para chegar ao alvo no prazo. */
  weeklyAmount: number | null;
  deadlinePassed: boolean;
};

export type GoalInput = {
  title: string;
  targetAmount: number;
  deadline?: string | null;
  description?: string | null;
  emoji?: string | null;
};

export const goalKeys = {
  all: ['goals'] as const,
  list: ['goals', 'list'] as const,
  detail: (id: string) => ['goals', 'detail', id] as const,
};

/** Emojis do protótipo (tela Nova Meta). */
export const GOAL_EMOJIS = ['✈️', '💻', '🎮', '🏠', '🚗', '📚', '💍', '🎸'];

export async function getGoals(): Promise<Goal[]> {
  const { data } = await api.get<Goal[]>('/goals');
  return data;
}

export async function getGoal(id: string): Promise<Goal> {
  const { data } = await api.get<Goal>(`/goals/${id}`);
  return data;
}

export async function createGoal(input: GoalInput): Promise<Goal> {
  const { data } = await api.post<Goal>('/goals', input);
  return data;
}

export async function updateGoal(id: string, input: GoalInput): Promise<Goal> {
  const { data } = await api.put<Goal>(`/goals/${id}`, input);
  return data;
}

/**
 * Apaga a meta. keepTransactions=false devolve o que foi guardado ao saldo das semanas
 * (apaga as despesas dos aportes); true mantém essas despesas como gastos comuns.
 */
export async function deleteGoal(id: string, keepTransactions: boolean): Promise<void> {
  await api.delete(`/goals/${id}`, { params: { keepTransactions } });
}

export async function depositToGoal(id: string, amount: number): Promise<Goal> {
  const { data } = await api.post<Goal>(`/goals/${id}/deposit`, { amount });
  return data;
}
