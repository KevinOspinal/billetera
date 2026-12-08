// Fechas: "AAAA-MM-DD". Meses: "AAAA-MM". Todo el cálculo va en UTC para que el texto nunca cambie de día.

const TIME_ZONE = process.env.APP_TIME_ZONE ?? "America/Bogota";

export function today(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function toUtc(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = toUtc(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) && value >= "2000-01-01";
}

export function monthOf(date: string) {
  return date.slice(0, 7);
}

export function shiftMonth(month: string, delta: number) {
  const date = toUtc(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}

export function shiftDay(date: string, delta: number) {
  const next = toUtc(date);
  next.setUTCDate(next.getUTCDate() + delta);
  return next.toISOString().slice(0, 10);
}

export function monthEnd(month: string) {
  return shiftDay(`${shiftMonth(month, 1)}-01`, -1);
}

export function daysBetween(from: string, to: string) {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

// Lunes de la semana de esa fecha.
export function weekStart(date: string) {
  return shiftDay(date, -((toUtc(date).getUTCDay() + 6) % 7));
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function formatMonth(month: string, style: "long" | "short" = "long") {
  const date = toUtc(`${month}-01`);
  if (style === "short") return capitalize(new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "UTC" }).format(date).replace(".", ""));
  const name = new Intl.DateTimeFormat("es-CO", { month: "long", timeZone: "UTC" }).format(date);
  return `${capitalize(name)} ${month.slice(0, 4)}`;
}

// "7 dic", o "7 dic 2025" si el año no es el de referencia.
export function formatShortDate(date: string, currentYear = date) {
  const text = `${Number(date.slice(8))} ${formatMonth(monthOf(date), "short").toLowerCase()}`;
  return date.slice(0, 4) === currentYear.slice(0, 4) ? text : `${text} ${date.slice(0, 4)}`;
}
