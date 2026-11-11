const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 350.5 → "R$ 350,50" */
export function formatMoney(value: number): string {
  return brl.format(value);
}

/**
 * Converte o que a pessoa digitou em número. Aceita "350", "350,50", "1.250,00" e "350.50".
 * Devolve NaN se não for um valor válido.
 */
export function parseMoney(text: string): number {
  const trimmed = text.trim().replace(/^R\$\s*/, '');
  if (!trimmed) return NaN;
  // Com vírgula, os pontos são separadores de milhar; sem vírgula, o ponto é o decimal.
  const normalized = trimmed.includes(',') ? trimmed.replace(/\./g, '').replace(',', '.') : trimmed;
  return /^\d+(\.\d{1,2})?$/.test(normalized) ? Number(normalized) : NaN;
}
