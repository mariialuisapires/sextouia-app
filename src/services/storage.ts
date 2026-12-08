// Armazenamento de chave/valor: SecureStore no celular; localStorage na versão web
// (o expo-secure-store não tem implementação web). A web só é usada para testar as telas no navegador.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

function webStorage(): Storage | null {
  return typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
}

export async function getItem(key: string): Promise<string | null> {
  if (!isWeb) return SecureStore.getItemAsync(key);
  const store = webStorage();
  return store ? store.getItem(key) : null;
}

export async function setItem(key: string, value: string): Promise<void> {
  if (!isWeb) return SecureStore.setItemAsync(key, value);
  const store = webStorage();
  if (store) store.setItem(key, value);
}

export async function deleteItem(key: string): Promise<void> {
  if (!isWeb) return SecureStore.deleteItemAsync(key);
  const store = webStorage();
  if (store) store.removeItem(key);
}
