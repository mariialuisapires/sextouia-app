import { api } from './api';
import type { Transaction } from './transactions';

/** Linha do extrato que não virou transação. position: linha do arquivo (CSV) ou ordem do lançamento (OFX). */
export type SkippedLine = { position: number; reason: string; preview: string };

export type ImportResult = {
  format: 'ofx' | 'csv';
  imported: number;
  duplicates: number;
  skippedFuture: number;
  from: string | null;
  to: string | null;
  /** Linhas com data ou valor ilegível, ou valor zerado (opcional: versões antigas da API não mandam). */
  skipped?: number;
  /** Até 20 exemplos, na ordem do arquivo. */
  skippedLines?: SkippedLine[];
};

/** Quem escolheu a categoria: a IA (Claude), as regras de palavras-chave ou a pessoa (ao editar). */
export type CategorySource = 'ai' | 'rules' | 'manual';

export type CategorizedTransaction = { transaction: Transaction; source: CategorySource };

export type CategorizeResult = {
  categorized: number;
  remaining: number;
  transactions: CategorizedTransaction[];
};

/** Resultado da última categorização, guardado no cache para a tela Categorização. */
export const categorizeKeys = { last: ['categorize', 'last'] as const };

export type StatementFile = { uri: string; name: string; mimeType?: string };

/** Envia o extrato (OFX ou CSV) como multipart/form-data, no campo "file". */
export async function importStatement(file: StatementFile, creditCard: boolean): Promise<ImportResult> {
  const form = new FormData();
  // No React Native, um arquivo no FormData é { uri, name, type }.
  form.append('file', { uri: file.uri, name: file.name, type: file.mimeType ?? 'application/octet-stream' } as unknown as Blob);
  form.append('creditCard', String(creditCard));

  const { data } = await api.post<ImportResult>('/transactions/import', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    transformRequest: (body) => body, // não deixa o axios tentar serializar o FormData
    timeout: 60000,
  });
  return data;
}

/** Categoriza as transações pendentes (regras de palavras-chave; na Sprint 6, a IA). */
export async function categorizeTransactions(): Promise<CategorizeResult> {
  const { data } = await api.post<CategorizeResult>('/transactions/categorize', null, { timeout: 60000 });
  return data;
}
