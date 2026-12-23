import { pool } from "./db.ts";
import { addDays } from "./dates.ts";
import { filterSql, type FilterKey } from "./filters.ts";
import type { Concert, Sweep, WatchItem } from "./types.ts";

export const WINDOW_DAYS = 30;

const CONCERT_COLS = `slug, date, end_date, time, time_note, title, url, venue, city, label, tone,
  tags, free, program, price, also, on_sale, on_sale_date, ticket_url, ticket_vendor, emphasis,
  featured_rank, featured_label, featured_title, featured_blurb, featured_why, updated_at`;

/** Not hidden and not finished as of `today` (Mexico City). */
const UPCOMING = "NOT hidden AND COALESCE(end_date, date) >= $1::date";

/** Upcoming concerts, chronological. A run already under way sorts as today. */
export async function upcomingConcerts(today: string, f: FilterKey = ""): Promise<Concert[]> {
  const { rows } = await pool().query<Concert>(
    `SELECT ${CONCERT_COLS} FROM concerts
     WHERE ${UPCOMING} AND ${filterSql(f)}
     ORDER BY GREATEST(date, $1::date), time NULLS LAST, emphasis DESC, title`,
    [today],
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

export async function featuredConcerts(today: string): Promise<Concert[]> {
  const { rows } = await pool().query<Concert>(
    `SELECT ${CONCERT_COLS} FROM concerts
     WHERE ${UPCOMING} AND featured_rank IS NOT NULL
     ORDER BY featured_rank, date LIMIT 5`,
    [today],
  );
  return rows;
}

export async function activeWatchItems(today: string): Promise<WatchItem[]> {
  const { rows } = await pool().query<WatchItem>(
    `SELECT slug, kind, tag, title, url, body, when_text, expires_on FROM watch_items
     WHERE active AND (expires_on IS NULL OR expires_on >= $1::date)
     ORDER BY array_position(ARRAY['none','soon','low','new'], kind), expires_on NULLS LAST, title`,
    [today],
  );
  return rows;
}

export async function lastSweep(): Promise<Sweep | null> {
  const { rows } = await pool().query<Sweep>(
    "SELECT source, concerts_seen, notes, created_at FROM sweeps ORDER BY created_at DESC LIMIT 1",
  );
  return rows[0] ?? null;
}
