import { api } from './api';

export type Budget = {
  id: string;
  weekStart: string; // "AAAA-MM-DD", sempre segunda-feira
  weekEnd: string; // domingo
  totalBudget: number;
  totalSpent: number;
  available: number;
  percentSpent: number;
  status: 'active' | 'closed';
};

export const budgetKeys = {
  all: ['budgets'] as const,
  current: ['budgets', 'current'] as const,
};

export async function getCurrentBudget(): Promise<Budget> {
  const { data } = await api.get<Budget>('/budgets/current');
  return data;
}

export async function getBudgets(): Promise<Budget[]> {
  const { data } = await api.get<Budget[]>('/budgets');
  return data;
}
