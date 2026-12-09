// Resumo da descrição que vem no extrato do banco.
// O Nubank escreve "Transferência enviada pelo Pix - NOME - •••.123.456-•• - BANCO (...)": numa linha
// o texto é cortado logo depois de "Pix -" e o nome, que é o que importa, some. Aqui separamos
// o tipo do lançamento ("Pix enviado") de quem está do outro lado ("NOME"). CPF/CNPJ e banco ficam de fora.

export type StatementSummary = {
  /** Tipo do lançamento ("Pix enviado", "Débito"...), ou null quando o texto não segue um padrão conhecido. */
  kind: string | null;
  /** Quem recebeu/enviou ou a loja; sem padrão conhecido, o texto original. */
  who: string;
};

// Do mais específico para o mais genérico ("... pelo Pix" antes de "Transferência enviada").
const PREFIXES: { prefix: string; kind: string }[] = [
  { prefix: 'transferencia enviada pelo pix', kind: 'Pix enviado' },
  { prefix: 'transferencia recebida pelo pix', kind: 'Pix recebido' },
  { prefix: 'reembolso recebido pelo pix', kind: 'Reembolso de Pix' },
  { prefix: 'reembolso enviado pelo pix', kind: 'Reembolso de Pix' },
  { prefix: 'transferencia enviada', kind: 'Transferência enviada' },
  { prefix: 'transferencia recebida', kind: 'Transferência recebida' },
  { prefix: 'compra no debito via nupay', kind: 'Débito via NuPay' },
  { prefix: 'compra no debito', kind: 'Débito' },
  { prefix: 'pagamento de boleto efetuado', kind: 'Boleto' },
];

/** Minúsculas e sem acento, para comparar sem se importar com a grafia do banco. */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function summarizeDescription(description: string): StatementSummary {
  const original = description.trim();
  // O Nubank separa os campos com " - ".
  const parts = original.split(/\s+-\s+/);
  if (parts.length < 2) return { kind: null, who: original };

  const head = normalize(parts[0]);
  const match = PREFIXES.find((p) => head === p.prefix);
  const who = parts[1].trim();
  // Segundo campo vazio ou já é o documento mascarado: melhor mostrar o texto todo.
  if (!match || who === '' || who.includes('•')) return { kind: null, who: original };

  return { kind: match.kind, who };
}
