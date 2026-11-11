import { create, isAxiosError } from 'axios';

// Definida em mobile/.env (veja .env.example). No celular, precisa ser o IP do Mac, não localhost.
const baseURL = process.env.EXPO_PUBLIC_API_URL;

if (!baseURL) {
  console.warn('EXPO_PUBLIC_API_URL não definida: crie mobile/.env a partir de .env.example.');
}

export const api = create({
  baseURL,
  timeout: 10000,
});

let onUnauthorized: (() => void) | null = null;

/** Coloca (ou tira) o JWT em todas as requisições seguintes. */
export function setAuthToken(token: string | null) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

/** Chamado quando a API recusa o token (expirado ou inválido). A sessão usa para deslogar. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Só desloga se a requisição foi feita com token; um 401 no login é só senha errada.
    if (isAxiosError(error) && error.response?.status === 401 && error.config?.headers?.Authorization) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);

type ProblemDetails = { title?: string; detail?: string; errors?: Record<string, string[]> };

/** Mensagem amigável a partir de um erro da API (ProblemDetails do ASP.NET) ou de rede. */
export function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) {
      return 'Sem conexão com a API. Confira se ela está rodando e se o celular está no mesmo Wi-Fi do computador.';
    }
    const data = error.response.data as ProblemDetails | undefined;
    const firstValidationError = data?.errors ? Object.values(data.errors).flat()[0] : undefined;
    return firstValidationError ?? data?.detail ?? data?.title ?? `Erro ${error.response.status}.`;
  }
  return 'Algo deu errado. Tente de novo.';
}
