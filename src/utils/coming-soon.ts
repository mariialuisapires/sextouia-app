import { useToast } from '@/contexts/toast';

/** Aviso (toast) para funções que ainda não existem no SextouIA. */
export function useComingSoon(): () => void {
  const { show } = useToast();
  return () => show('Disponível em breve');
}
