import { api } from './api';

export type User = {
  id: string;
  name: string;
  email: string;
  weeklyIncome: number;
};

export type AuthResponse = {
  token: string;
  expiresAt: string;
  user: User;
};

export type RegisterData = {
  name: string;
  email: string;
  password: string;
  weeklyIncome: number;
};

export async function login(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
  return data;
}

export async function register(registerData: RegisterData): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', registerData);
  return data;
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>('/users/me');
  return data;
}

/** Atualiza nome e renda semanal (a nova renda vale a partir da semana atual). */
export async function updateMe(data: { name: string; weeklyIncome: number }): Promise<User> {
  const { data: user } = await api.put<User>('/users/me', data);
  return user;
}
