import { api } from './api';
import type { Category } from './categories';

export type TransactionType = 'income' | 'expense';

export type Transaction = {
  id: string;
  description: string;
  amount: number;
  date: string; // "AAAA-MM-DD"
  type: TransactionType;
  source: 'manual' | 'ofx' | 'csv';
  isCategorized: boolean;
  notes: string | null;
  category: Category | null;
  weeklyBudgetId: string | null;
  /** Preenchido quando o lançamento é um aporte em meta (não pode ser editado; excluir desfaz o aporte). */
  goalId: string | null;
  /** Quem escolheu a categoria automaticamente: IA ou regras. null = a pessoa escolheu ou está sem categoria. */
  categorySource: 'ai' | 'rules' | null;
  /** Em que a IA ou a regra se baseou (ex.: "Contém “ifood”"). */
  categoryReason: string | null;
};

export type TransactionFilter = {
  type?: TransactionType;
  uncategorized?: boolean;
  from?: string;
  to?: string;
  limit?: number;
};

export type TransactionInput = {
  description: string;
  amount: number;
  date: string;
  type: TransactionType;
  categoryId?: string | null;
  notes?: string | null;
};

export const transactionKeys = {
  all: ['transactions'] as const,
  list: (filter: TransactionFilter) => ['transactions', 'list', filter] as const,
  detail: (id: string) => ['transactions', 'detail', id] as const,
};

export async function getTransactions(filter: TransactionFilter = {}): Promise<Transaction[]> {
  const { data } = await api.get<Transaction[]>('/transactions', { params: filter });
  return data;
}

export async function getTransaction(id: string): Promise<Transaction> {
  const { data } = await api.get<Transaction>(`/transactions/${id}`);
  return data;
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const { data } = await api.post<Transaction>('/transactions', input);
  return data;
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<Transaction> {
  const { data } = await api.put<Transaction>(`/transactions/${id}`, input);
  return data;
}

export async function deleteTransaction(id: string): Promise<void> {
  await api.delete(`/transactions/${id}`);
}
