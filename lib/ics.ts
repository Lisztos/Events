import { addDays } from "./dates.ts";
import { stripMarkup } from "./markup.tsx";
import type { Concert } from "./types.ts";

// RFC 5545 feed. Timed events use TZID=America/Mexico_City; runs and entries
// without a time are all-day events. Mexico City has had no DST since 2022,
// so the VTIMEZONE is a single fixed UTC-6 rule.

const VTIMEZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:America/Mexico_City",
  "BEGIN:STANDARD",
  "DTSTART:19700101T000000",
  "TZOFFSETFROM:-0600",
  "TZOFFSETTO:-0600",
  "TZNAME:CST",
  "END:STANDARD",
  "END:VTIMEZONE",
];

const DEFAULT_DURATION_MIN = 120;

export function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold to 75 octets per line (UTF-8), never splitting a character. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > limit) {
      out.push(cur);
      cur = "";
      bytes = 0;
      limit = 74; // continuation lines start with a space
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

const compactDate = (d: string) => d.replace(/-/g, "");

function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function localPlusMinutes(date: string, time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  const d = addDays(date, Math.floor(total / 1440));
  const mm = total % 1440;
  return `${compactDate(d)}T${String(Math.floor(mm / 60)).padStart(2, "0")}${String(mm % 60).padStart(2, "0")}00`;
}

export function buildIcs(concerts: Concert[], opts: { name: string; host: string }): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cartelera Clasica//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(opts.name)}`,
    "X-WR-TIMEZONE:America/Mexico_City",
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
    ...VTIMEZONE,
  ];

  for (const c of concerts) {
    const link = c.ticket_url ?? c.url;
    const allDay = !c.time || (c.end_date !== null && c.end_date !== c.date);
    const desc = [
      stripMarkup(c.program),
      c.time_note ? `Horario: ${c.time_note}` : "",
      c.also ? c.also : "",
      c.price ? `Precio: ${c.price}` : "",
      c.free ? "Entrada libre" : "",
      link ? `Boletos / info: ${link}` : "",
    ].filter(Boolean).join("\n");

    lines.push("BEGIN:VEVENT", `UID:${c.slug}@${opts.host}`, `DTSTAMP:${utcStamp(new Date(c.updated_at))}`);
    if (allDay) {
      lines.push(
        `DTSTART;VALUE=DATE:${compactDate(c.date)}`,
        `DTEND;VALUE=DATE:${compactDate(addDays(c.end_date ?? c.date, 1))}`,
      );
    } else {
      const t = c.time!.slice(0, 5);
      lines.push(
        `DTSTART;TZID=America/Mexico_City:${localPlusMinutes(c.date, t, 0)}`,
        `DTEND;TZID=America/Mexico_City:${localPlusMinutes(c.date, t, DEFAULT_DURATION_MIN)}`,
      );
    }
    lines.push(`SUMMARY:${escapeText(stripMarkup(c.title))}`);
    const where = [c.venue, c.city === "Cuernavaca" ? "Cuernavaca, Morelos" : "Ciudad de México"].filter(Boolean).join(", ");
    lines.push(`LOCATION:${escapeText(where)}`);
    if (desc) lines.push(`DESCRIPTION:${escapeText(desc)}`);
    if (link) lines.push(`URL:${link}`);
    if (c.label) lines.push(`CATEGORIES:${escapeText(c.label)}`);
    lines.push("TRANSP:TRANSPARENT", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
