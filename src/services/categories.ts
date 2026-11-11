import { api } from './api';

export type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
};

export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>('/categories');
  return data;
}

export const categoryKeys = { all: ['categories'] as const };

/** Cria uma categoria personalizada. icon é um emoji; color é "#RRGGBB". */
export async function createCategory(input: { name: string; icon: string; color: string }): Promise<Category> {
  const { data } = await api.post<Category>('/categories', input);
  return data;
}
