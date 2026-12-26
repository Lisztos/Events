import { pool } from "./db.ts";
import { addDays } from "./dates.ts";
import { filterSql, type FilterKey } from "./filters.ts";
import type { City, Concert, Sweep, WatchItem } from "./types.ts";

export const WINDOW_DAYS = 30;

const CONCERT_COLS = `c.slug, c.date, c.end_date, c.time, c.time_note, c.title, c.url, c.venue, c.city,
  ci.name AS city_name, ci.region AS city_region, ci.timezone AS city_timezone,
  c.label, c.tone, c.tags, c.free, c.program, c.price, c.also, c.on_sale, c.on_sale_date,
  c.ticket_url, c.ticket_vendor, c.emphasis, c.featured_rank, c.featured_label, c.featured_title,
  c.featured_blurb, c.featured_why, c.updated_at`;

/** Today in the concert's own city. */
const CITY_TODAY = "(now() AT TIME ZONE ci.timezone)::date";

/** Not hidden and not finished as of today in its city. */
const UPCOMING = `NOT c.hidden AND COALESCE(c.end_date, c.date) >= ${CITY_TODAY}`;

const FROM = "FROM concerts c JOIN cities ci ON ci.slug = c.city";

const CITY_COLS = "slug, name, region, timezone, sources, guide";

export async function getCity(slug: string): Promise<City | null> {
  const { rows } = await pool().query<City>(`SELECT ${CITY_COLS} FROM cities WHERE slug = $1`, [slug]);
  return rows[0] ?? null;
}

export interface CitySummary extends City {
  /** Upcoming concerts within the window. */
  upcoming: number;
  next_date: string | null;
}

/** Every city, with how many concerts it has in the next WINDOW_DAYS days. */
export async function listCities(): Promise<CitySummary[]> {
  const { rows } = await pool().query<CitySummary>(
    `SELECT ci.slug, ci.name, ci.region, ci.timezone, ci.sources, ci.guide,
       count(c.slug) FILTER (WHERE c.date <= ${CITY_TODAY} + ${WINDOW_DAYS})::int AS upcoming,
       -- GREATEST skips NULLs, so the filter keeps cities without concerts at NULL.
       (min(GREATEST(c.date, ${CITY_TODAY})) FILTER (WHERE c.slug IS NOT NULL))::text AS next_date
     FROM cities ci
     LEFT JOIN concerts c ON c.city = ci.slug AND ${UPCOMING}
     GROUP BY ci.slug
     ORDER BY ci.name`,
  );
  return rows;
}

/**
 * Upcoming concerts, chronological. A run already under way sorts as today.
 * Without a city, every city is included.
 */
export async function upcomingConcerts(opts: { city?: string; f?: FilterKey } = {}): Promise<Concert[]> {
  const params: unknown[] = [];
  const where = [UPCOMING, filterSql(opts.f ?? "")];
  if (opts.city) {
    params.push(opts.city);
    where.push(`c.city = $${params.length}`);
  }
  const { rows } = await pool().query<Concert>(
    `SELECT ${CONCERT_COLS} ${FROM}
     WHERE ${where.join(" AND ")}
     ORDER BY GREATEST(c.date, ${CITY_TODAY}), c.time NULLS LAST, c.emphasis DESC, c.title`,
    params,
  );
  return rows;
}

export function splitWindow(concerts: Concert[], today: string) {
  const edge = addDays(today, WINDOW_DAYS);
  return {
    inWindow: concerts.filter((c) => c.date <= edge),
    later: concerts.filter((c) => c.date > edge),
    edge,
  };
}

export async function featuredConcerts(city: string): Promise<Concert[]> {
  const { rows } = await pool().query<Concert>(
    `SELECT ${CONCERT_COLS} ${FROM}
     WHERE ${UPCOMING} AND c.city = $1 AND c.featured_rank IS NOT NULL
     ORDER BY c.featured_rank, c.date LIMIT 5`,
    [city],
  );
  return rows;
}

export async function activeWatchItems(city: string): Promise<WatchItem[]> {
  const { rows } = await pool().query<WatchItem>(
    `SELECT w.slug, w.city, w.kind, w.tag, w.title, w.url, w.body, w.when_text, w.expires_on
     FROM watch_items w JOIN cities ci ON ci.slug = w.city
     WHERE w.active AND w.city = $1 AND (w.expires_on IS NULL OR w.expires_on >= ${CITY_TODAY})
     ORDER BY array_position(ARRAY['none','soon','low','new'], w.kind), w.expires_on NULLS LAST, w.title`,
    [city],
  );
  return rows;
}

/** The most recent sweep that covered this city. */
export async function lastSweep(city: string): Promise<Sweep | null> {
  const { rows } = await pool().query<Sweep>(
    `SELECT source, cities, concerts_seen, notes, created_at FROM sweeps
     WHERE $1 = ANY(cities) ORDER BY created_at DESC LIMIT 1`,
    [city],
  );
  return rows[0] ?? null;
}
