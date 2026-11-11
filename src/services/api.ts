import { create } from 'axios';

// Definida em mobile/.env (veja .env.example). No celular, precisa ser o IP do Mac, não localhost.
const baseURL = process.env.EXPO_PUBLIC_API_URL;

if (!baseURL) {
  console.warn('EXPO_PUBLIC_API_URL não definida: crie mobile/.env a partir de .env.example.');
}

export const api = create({
  baseURL,
  timeout: 10000,
});
