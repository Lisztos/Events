// Dates travel as "YYYY-MM-DD" strings in the city's own time zone; arithmetic is
// done on UTC midnights so no server offset leaks in. "Today" always depends on
// a time zone, because a city's date can differ from the server's.

/** Time zone of the original listings; used where no city is given. */
export const TZ = "America/Mexico_City";

export const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const WEEKDAYS_LONG = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
export const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Today's date in a time zone as YYYY-MM-DD. */
export function todayIn(tz: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Today's date in Mexico City as YYYY-MM-DD. */
export function todayMx(now: Date = new Date()): string {
  return todayIn(TZ, now);
}

/** Calendar date of an instant in a time zone, as YYYY-MM-DD. */
export function dateIn(tz: string, instant: Date): string {
  return todayIn(tz, instant);
}

/** True when the runtime knows this IANA time zone name. */
export function isValidTimeZone(tz: string): boolean {
  if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/.test(tz)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Offset of a time zone from UTC at an instant, in milliseconds (east positive). */
function offsetMs(tz: string, instant: Date): number {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(instant).map((x) => [x.type, x.value]),
  );
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/**
 * The instant of a local wall-clock time ("YYYY-MM-DD", "HH:MM") in a time zone.
 * A time skipped by a DST change resolves using the offset from before the change.
 */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const [y, m, d] = parts(date);
  const [hh, mm] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let t = wall - offsetMs(tz, new Date(wall));
  t = wall - offsetMs(tz, new Date(t));
  return new Date(t);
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

/** "Thu 22 Oct", for the English text of the city picker. */
export function cardDate(d: string): string {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { ...o, timeZone: "UTC" }).format(utc(d));
  return `${f({ weekday: "short" })} ${day(d)} ${f({ month: "short" })}`;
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
