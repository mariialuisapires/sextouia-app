import { Alert } from 'react-native';

/** Aviso para funções que ainda serão implementadas nas próximas sprints. */
export function showComingSoon(feature: string) {
  Alert.alert('Em breve', `${feature} estará disponível em uma próxima versão do SextouIA.`);
}
