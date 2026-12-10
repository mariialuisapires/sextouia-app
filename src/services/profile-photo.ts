// Foto de perfil, guardada na API (coluna users.profile_photo) como data URL de um JPEG 256×256.
// Fica fora do User da sessão: o SecureStore guarda o usuário e não é lugar para imagem.
import { api } from './api';

export const profilePhotoKeys = {
  me: ['users', 'me', 'photo'] as const,
};

/** Data URL da foto ("data:image/jpeg;base64,...") ou null sem foto. */
export async function getProfilePhoto(): Promise<string | null> {
  const { data } = await api.get<{ photo: string | null }>('/users/me/photo');
  return data.photo;
}

export async function updateProfilePhoto(photo: string): Promise<string | null> {
  const { data } = await api.put<{ photo: string | null }>('/users/me/photo', { photo });
  return data.photo;
}

export async function deleteProfilePhoto(): Promise<void> {
  await api.delete('/users/me/photo');
}
