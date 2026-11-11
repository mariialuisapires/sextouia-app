const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 350.5 → "R$ 350,50" */
export function formatMoney(value: number): string {
  return brl.format(value);
}

const brlWhole = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

/** Sem centavos quando o valor é inteiro, como nas metas do protótipo: "R$ 1.200", "R$ 350,50". */
export function formatMoneyCompact(value: number): string {
  return Number.isInteger(value) ? brlWhole.format(value) : brl.format(value);
}

/** 32.9 → "32,90" (para preencher um campo de valor ao editar). */
export function toMoneyInput(value: number): string {
  return value.toFixed(2).replace('.', ',');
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
