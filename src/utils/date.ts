// A API manda datas como "AAAA-MM-DD" (DateOnly). Não usamos new Date("AAAA-MM-DD"),
// porque isso vira meia-noite UTC e, no Brasil (UTC-3), mostraria o dia anterior.

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

type DateParts = { year: number; month: number; day: number };

function parse(iso: string): DateParts {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Data local de hoje no formato da API: "2026-11-11". */
export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Segunda-feira da semana da data (semana do app: segunda a domingo). */
export function weekStartOf(iso: string): string {
  const d = fromIsoDate(iso);
  const daysSinceMonday = (d.getDay() + 6) % 7; // getDay: domingo = 0
  return addDays(iso, -daysSinceMonday);
}

export function addDays(iso: string, days: number): string {
  const { year, month, day } = parse(iso);
  const d = new Date(year, month - 1, day + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-11-09", "2026-11-15" → "09 Nov — 15 Nov" (como no protótipo). */
export function formatWeekRange(start: string, end: string): string {
  const s = parse(start);
  const e = parse(end);
  return `${pad(s.day)} ${MONTHS[s.month - 1]} — ${pad(e.day)} ${MONTHS[e.month - 1]}`;
}

/** "2026-11-03" → "03/11" */
export function formatShortDate(iso: string): string {
  const { month, day } = parse(iso);
  return `${pad(day)}/${pad(month)}`;
}

/** Date (horário local) → "AAAA-MM-DD". */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "AAAA-MM-DD" → Date ao meio-dia local (meio-dia evita escorregar de dia em mudanças de fuso). */
export function fromIsoDate(iso: string): Date {
  const { year, month, day } = parse(iso);
  return new Date(year, month - 1, day, 12);
}

/** "2026-11-11" → "11/11/2026" */
export function formatFullDate(iso: string): string {
  const { year, month, day } = parse(iso);
  return `${pad(day)}/${pad(month)}/${year}`;
}

/** "2026-12-20" ou "2026-08-03T14:00:00" → "Dez/2026" */
export function formatMonthYear(isoDateOrDateTime: string): string {
  const { year, month } = parse(isoDateOrDateTime.slice(0, 10));
  return `${MONTHS[month - 1]}/${year}`;
}

/** "Hoje", "Ontem" ou "03/11". */
export function formatRelativeDay(iso: string): string {
  const today = todayIso();
  if (iso === today) return 'Hoje';
  if (iso === addDays(today, -1)) return 'Ontem';
  return formatShortDate(iso);
}
