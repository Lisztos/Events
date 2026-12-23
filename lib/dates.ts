// All "today" logic is in America/Mexico_City. Dates travel as "YYYY-MM-DD"
// strings; arithmetic is done on UTC midnights so no local offset leaks in.

export const TZ = "America/Mexico_City";

export const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const WEEKDAYS_LONG = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
export const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Today's date in Mexico City as YYYY-MM-DD. */
export function todayMx(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Calendar date in Mexico City of an instant, as YYYY-MM-DD. */
export function dateInMx(instant: Date): string {
  return todayMx(instant);
}

function parts(d: string): [number, number, number] {
  const [y, m, day] = d.split("-").map(Number);
  return [y, m, day];
}

function utc(d: string): Date {
  const [y, m, day] = parts(d);
  return new Date(Date.UTC(y, m - 1, day));
}

export function addDays(d: string, n: number): string {
  const t = utc(d);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((utc(b).getTime() - utc(a).getTime()) / 86_400_000);
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = parts(s);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export function weekday(d: string): string {
  return WEEKDAYS[utc(d).getUTCDay()];
}

export function day(d: string): number {
  return parts(d)[2];
}

export function monthKey(d: string): string {
  return d.slice(0, 7);
}

/** "Octubre 2026" */
export function monthHeading(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** "22 oct" */
export function shortDate(d: string): string {
  const [, m, dd] = parts(d);
  return `${dd} ${MONTHS_SHORT[m - 1]}`;
}

/** "jueves 22 de octubre de 2026" */
export function longDate(d: string): string {
  const [y, m, dd] = parts(d);
  return `${WEEKDAYS_LONG[utc(d).getUTCDay()]} ${dd} de ${MONTHS[m - 1].toLowerCase()} de ${y}`;
}

/** "19:00:00" -> "19:00" */
export function hhmm(t: string | null): string | null {
  return t ? t.slice(0, 5) : null;
}
