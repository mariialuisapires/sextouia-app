// Escolhe (galeria) ou tira (câmera) uma foto quadrada e reduz para 256×256 em JPEG,
// uns 20 KB em base64: pequena o bastante para ir no corpo da requisição.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export type PhotoSource = 'library' | 'camera';

const SIZE = 256;

/** Data URL do JPEG reduzido, ou null se a pessoa desistiu. Lança Error com a mensagem se faltar permissão. */
export async function pickProfilePhoto(source: PhotoSource): Promise<string | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      source === 'camera'
        ? 'Permita o acesso à câmera nos Ajustes do celular para tirar a foto.'
        : 'Permita o acesso às fotos nos Ajustes do celular para escolher a imagem.',
    );
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1,
  };
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || result.assets.length === 0) return null;

  const asset = result.assets[0];
  // Recorte quadrado no centro (o Android e a web nem sempre respeitam o aspect) e depois a redução.
  const side = Math.min(asset.width, asset.height);
  const context = ImageManipulator.manipulate(asset.uri);
  if (side > 0 && asset.width !== asset.height) {
    context.crop({ originX: (asset.width - side) / 2, originY: (asset.height - side) / 2, width: side, height: side });
  }
  context.resize({ width: SIZE, height: SIZE });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!saved.base64) throw new Error('Não foi possível preparar a foto.');
  return `data:image/jpeg;base64,${saved.base64}`;
}
