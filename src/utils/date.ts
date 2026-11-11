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

function addDays(iso: string, days: number): string {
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

/** "Hoje", "Ontem" ou "03/11". */
export function formatRelativeDay(iso: string): string {
  const today = todayIso();
  if (iso === today) return 'Hoje';
  if (iso === addDays(today, -1)) return 'Ontem';
  return formatShortDate(iso);
}
