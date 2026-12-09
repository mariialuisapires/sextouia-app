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

/** "1234567" → "1.234.567" */
function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 1000 → "1.000,00" (para preencher um campo de valor ao editar). */
export function toMoneyInput(value: number): string {
  const [integer, cents] = value.toFixed(2).split('.');
  return `${groupThousands(integer)},${cents}`;
}

/** O banco guarda DECIMAL(10,2): até 8 dígitos antes da vírgula. */
const MAX_INTEGER_DIGITS = 8;

/**
 * Formata enquanto a pessoa digita: pontos de milhar na hora e no máximo 2 casas depois da vírgula.
 * "1000" → "1.000"; "1000,5" → "1.000,5"; ",5" → "0,5". Os pontos que já estão no texto são
 * os de milhar (colocados aqui mesmo), por isso são descartados e recalculados.
 */
export function formatMoneyTyping(text: string): string {
  const clean = text.replace(/[^\d,]/g, '');
  const comma = clean.indexOf(',');
  const hasComma = comma >= 0;
  const integerRaw = hasComma ? clean.slice(0, comma) : clean;
  const decimals = hasComma ? clean.slice(comma + 1).replace(/,/g, '').slice(0, 2) : '';

  const integer = integerRaw.replace(/^0+(?=\d)/, '').slice(0, MAX_INTEGER_DIGITS);
  if (!hasComma) return groupThousands(integer);
  return `${groupThousands(integer === '' ? '0' : integer)},${decimals}`;
}

/** Ao sair do campo: completa as 2 casas ("1.000" → "1.000,00"; "1.000,5" → "1.000,50"). */
export function finishMoneyInput(text: string): string {
  const value = parseMoney(text);
  return Number.isNaN(value) ? text : toMoneyInput(value);
}

/**
 * Converte o que a pessoa digitou em número. Aceita "350", "350,50", "1.250,00", "1.000" e "350.50".
 * Devolve NaN se não for um valor válido.
 */
export function parseMoney(text: string): number {
  // Vírgula sem centavos ("1.000,") vale como valor inteiro.
  const trimmed = text.trim().replace(/^R\$\s*/, '').replace(/,$/, '');
  if (!trimmed) return NaN;
  // Com vírgula, os pontos são separadores de milhar. Sem vírgula, "1.000" e "12.345.678"
  // (grupos de 3) também são milhar; qualquer outro ponto é o decimal ("350.50").
  const normalized = trimmed.includes(',')
    ? trimmed.replace(/\./g, '').replace(',', '.')
    : /^\d{1,3}(\.\d{3})+$/.test(trimmed)
      ? trimmed.replace(/\./g, '')
      : trimmed;
  return /^\d+(\.\d{1,2})?$/.test(normalized) ? Number(normalized) : NaN;
}
