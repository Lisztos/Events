import type { PoolClient } from "pg";
import { pool } from "./db.ts";
import { isValidDate, isValidTimeZone, todayMx } from "./dates.ts";

// POST /api/ingest: validate everything, then upsert in one transaction.
// Omitted fields keep their stored value; null clears (or resets to the
// column default for NOT NULL columns). Any error rolls back the lot.

type Kind =
  | "text" | "longtext" | "date" | "time" | "url" | "bool" | "tags" | "slug"
  | "city" | "cities" | "timezone" | "sources"
  | { enum: readonly string[] } | { int: [number, number] };

interface Field {
  kind: Kind;
  /** NOT NULL column with a default: null resets to the default. */
  hasDefault?: boolean;
  /** NOT NULL column without a default: null is an error. */
  required?: boolean;
}

const CONCERT_FIELDS: Record<string, Field> = {
  slug: { kind: "slug", required: true },
  date: { kind: "date", required: true },
  end_date: { kind: "date" },
  time: { kind: "time" },
  time_note: { kind: "text" },
  title: { kind: "text", required: true },
  url: { kind: "url" },
  image_url: { kind: "url" },
  venue: { kind: "text" },
  city: { kind: "city", required: true },
  label: { kind: "text" },
  tone: { kind: { enum: ["a", "b", "c"] }, hasDefault: true },
  tags: { kind: "tags", hasDefault: true },
  free: { kind: "bool", hasDefault: true },
  program: { kind: "text" },
  price: { kind: "text" },
  also: { kind: "text" },
  on_sale: { kind: { enum: ["on_sale", "not_yet", "low", "sold_out", "unknown"] }, hasDefault: true },
  on_sale_date: { kind: "date" },
  ticket_url: { kind: "url" },
  ticket_vendor: { kind: "text" },
  emphasis: { kind: { int: [0, 1] }, hasDefault: true },
  featured_rank: { kind: { int: [1, 99] } },
  featured_label: { kind: "text" },
  featured_title: { kind: "text" },
  featured_blurb: { kind: "text" },
  featured_why: { kind: "text" },
  source: { kind: "text" },
  hidden: { kind: "bool", hasDefault: true },
};

const WATCH_FIELDS: Record<string, Field> = {
  slug: { kind: "slug", required: true },
  city: { kind: "city", required: true },
  kind: { kind: { enum: ["none", "soon", "low", "new"] }, required: true },
  tag: { kind: "text", required: true },
  title: { kind: "text", required: true },
  url: { kind: "url" },
  image_url: { kind: "url" },
  body: { kind: "text" },
  when_text: { kind: "text" },
  expires_on: { kind: "date" },
  active: { kind: "bool", hasDefault: true },
};

const CITY_FIELDS: Record<string, Field> = {
  slug: { kind: "slug", required: true },
  name: { kind: "text", required: true },
  region: { kind: "text" },
  timezone: { kind: "timezone", required: true },
  sources: { kind: "sources", hasDefault: true },
  guide: { kind: "longtext" },
};

const CONCERT_NEW_REQUIRED = ["date", "title", "city"];
const WATCH_NEW_REQUIRED = ["title", "tag", "kind", "city"];
const CITY_NEW_REQUIRED = ["name", "timezone"];
/** City slugs that would collide with the site's own paths. */
const RESERVED_CITY_SLUGS = new Set(["api", "calendar", "cities", "privacy"]);
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_TEXT = 5000;
/** City guides are longer: a city can have dozens of sources. */
const MAX_LONGTEXT = 20000;
const MAX_ITEMS = 2000;

export interface IngestError {
  where: string;
  message: string;
}

export interface Counts {
  cities: { inserted: number; updated: number };
  concerts: { inserted: number; updated: number };
  watch: { inserted: number; updated: number };
  hidden: number;
}

export type IngestResult =
  | { ok: true; counts: Counts }
  | { ok: false; errors: IngestError[]; counts: Counts };

type Row = Record<string, unknown>;

export function slugify(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

function checkValue(kind: Kind, v: unknown): string | null {
  if (typeof kind === "object" && "enum" in kind) {
    return typeof v === "string" && kind.enum.includes(v) ? null : `must be one of ${kind.enum.join(", ")}`;
  }
  if (typeof kind === "object" && "int" in kind) {
    const [lo, hi] = kind.int;
    return Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? null : `must be an integer ${lo}–${hi}`;
  }
  switch (kind) {
    case "text":
      if (typeof v !== "string") return "must be a string";
      return v.length > MAX_TEXT ? `must be at most ${MAX_TEXT} characters` : null;
    case "longtext":
      if (typeof v !== "string") return "must be a string";
      return v.length > MAX_LONGTEXT ? `must be at most ${MAX_LONGTEXT} characters` : null;
    case "slug":
      return typeof v === "string" && SLUG_RE.test(v) && v.length <= 120
        ? null
        : "must be lowercase letters, digits and single hyphens";
    case "city":
      // Matched case-insensitively, so "CDMX" and "cdmx" name the same city.
      return typeof v === "string" && SLUG_RE.test(v.toLowerCase()) && v.length <= 60
        ? null
        : "must be a city slug (letters, digits and single hyphens)";
    case "cities":
      if (!Array.isArray(v) || v.length > 50) return "must be an array of city slugs";
      for (const c of v) {
        if (typeof c !== "string" || !SLUG_RE.test(c.toLowerCase())) {
          return `must be an array of city slugs (bad value: ${JSON.stringify(c)})`;
        }
      }
      return null;
    case "timezone":
      return typeof v === "string" && isValidTimeZone(v)
        ? null
        : "must be an IANA time zone name, e.g. America/Mexico_City or Europe/Berlin";
    case "sources": {
      const bad = "must be an array of { \"name\", \"url\" } objects with http(s) URLs";
      if (!Array.isArray(v) || v.length > 30) return bad;
      for (const x of v) {
        if (typeof x !== "object" || x === null || Array.isArray(x)) return bad;
        const keys = Object.keys(x);
        if (keys.length !== 2 || !keys.includes("name") || !keys.includes("url")) return bad;
        if (checkValue("text", (x as Row).name) || checkValue("url", (x as Row).url)) return bad;
      }
      return null;
    }
    case "date":
      return typeof v === "string" && isValidDate(v) ? null : "must be a real date as YYYY-MM-DD";
    case "time":
      return typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : "must be HH:MM (24 h)";
    case "url":
      if (typeof v !== "string") return "must be a string";
      try {
        const u = new URL(v);
        return u.protocol === "http:" || u.protocol === "https:" ? null : "must be an http(s) URL";
      } catch {
        return "must be an http(s) URL";
      }
    case "bool":
      return typeof v === "boolean" ? null : "must be true or false";
    case "tags":
      if (!Array.isArray(v)) return "must be an array of strings";
      for (const t of v) {
        if (typeof t !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(t)) {
          return `must be an array of lowercase tag strings (bad value: ${JSON.stringify(t)})`;
        }
      }
      return null;
  }
}

function normalize(kind: Kind, v: unknown): unknown {
  if (kind === "tags") return [...new Set(v as string[])];
  if (kind === "city") return (v as string).toLowerCase();
  if (kind === "cities") return [...new Set((v as string[]).map((c) => c.toLowerCase()))];
  return v;
}

/** Shape-check one item. Returns the cleaned object (only known keys). */
function validateItem(
  item: unknown,
  where: string,
  fields: Record<string, Field>,
  errors: IngestError[],
): Row | null {
  if (typeof item !== "object" || item === null || Array.isArray(item)) {
    errors.push({ where, message: "must be an object" });
    return null;
  }
  const out: Row = {};
  for (const [key, value] of Object.entries(item)) {
    const field = fields[key];
    if (!field) {
      errors.push({ where: `${where} (${key})`, message: "unknown field" });
      continue;
    }
    if (value === null) {
      if (field.required) errors.push({ where: `${where} (${key})`, message: "cannot be null" });
      else out[key] = null;
      continue;
    }
    const msg = checkValue(field.kind, value);
    if (msg) errors.push({ where: `${where} (${key})`, message: msg });
    else out[key] = normalize(field.kind, value);
  }
  return out;
}

/**
 * sweep.created_at: when the sources were actually read, if not "now".
 * A plain date means noon that day in Mexico City (today means now);
 * a timestamp needs an explicit offset. Future values are rejected so a
 * typo can never make old data look fresh.
 */
export function sweepCreatedAt(v: unknown, now: Date = new Date()): { value: string | null } | { error: string } {
  if (typeof v === "string" && isValidDate(v)) {
    const today = todayMx(now);
    if (v > today) return { error: "must not be in the future" };
    return { value: v === today ? null : `${v}T12:00:00-06:00` };
  }
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(v)) {
    const t = new Date(v);
    if (Number.isNaN(t.getTime()) || !isValidDate(v.slice(0, 10))) return { error: "must be a real date or timestamp" };
    if (t.getTime() > now.getTime() + 5 * 60_000) return { error: "must not be in the future" };
    return { value: t.toISOString() };
  }
  return { error: "must be YYYY-MM-DD or an ISO timestamp with offset, e.g. 2026-08-25T18:30:00-06:00" };
}

function zeroCounts(): Counts {
  return {
    cities: { inserted: 0, updated: 0 },
    concerts: { inserted: 0, updated: 0 },
    watch: { inserted: 0, updated: 0 },
    hidden: 0,
  };
}

export async function ingest(body: unknown): Promise<IngestResult> {
  const errors: IngestError[] = [];
  const fail = (): IngestResult => ({ ok: false, errors, counts: zeroCounts() });

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    errors.push({ where: "body", message: "must be a JSON object" });
    return fail();
  }
  const b = body as Row;
  for (const key of Object.keys(b)) {
    if (!["cities", "concerts", "watch", "hide", "sweep"].includes(key)) {
      errors.push({ where: key, message: "unknown top-level key" });
    }
  }
  const list = (key: string): unknown[] => {
    const v = b[key];
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) {
      errors.push({ where: key, message: "must be an array" });
      return [];
    }
    if (v.length > MAX_ITEMS) errors.push({ where: key, message: `at most ${MAX_ITEMS} items per request` });
    return v;
  };

  // 1. Shape validation.
  const cities: Row[] = [];
  list("cities").forEach((raw, i) => {
    const where = `cities[${i}]`;
    const c = validateItem(raw, where, CITY_FIELDS, errors);
    if (!c) return;
    if (c.slug === undefined) {
      errors.push({ where: `${where} (slug)`, message: "missing" });
      return;
    }
    if (RESERVED_CITY_SLUGS.has(c.slug as string)) {
      errors.push({ where: `${where} (slug)`, message: `"${c.slug}" is reserved; pick another slug` });
      return;
    }
    cities.push({ ...c, __where: where });
  });

  const concerts: Row[] = [];
  list("concerts").forEach((raw, i) => {
    const where = `concerts[${i}]`;
    const c = validateItem(raw, where, CONCERT_FIELDS, errors);
    if (!c) return;
    if (c.slug === undefined) {
      if (typeof c.date === "string" && typeof c.title === "string" && slugify(c.title)) {
        c.slug = `${c.date}-${slugify(c.title)}`;
      } else {
        errors.push({ where: `${where} (slug)`, message: "missing; send slug, or date and title to derive it" });
        return;
      }
    }
    concerts.push({ ...c, __where: where });
  });

  const watch: Row[] = [];
  list("watch").forEach((raw, i) => {
    const where = `watch[${i}]`;
    const w = validateItem(raw, where, WATCH_FIELDS, errors);
    if (!w) return;
    if (w.slug === undefined) {
      if (typeof w.title === "string" && slugify(w.title)) w.slug = slugify(w.title);
      else {
        errors.push({ where: `${where} (slug)`, message: "missing; send slug or title" });
        return;
      }
    }
    watch.push({ ...w, __where: where });
  });

  const hide: string[] = [];
  list("hide").forEach((s, i) => {
    const msg = checkValue("slug", s);
    if (msg) errors.push({ where: `hide[${i}]`, message: msg });
    else hide.push(s as string);
  });

  let sweep: Row = {};
  let sweptAt: string | null = null;
  if (b.sweep !== undefined && b.sweep !== null) {
    const isObj = typeof b.sweep === "object" && !Array.isArray(b.sweep);
    const { created_at, ...rest } = isObj ? (b.sweep as Row) : ({} as Row);
    const s = validateItem(
      isObj ? rest : b.sweep,
      "sweep",
      { source: { kind: "text" }, notes: { kind: "text" }, cities: { kind: "cities" } },
      errors,
    );
    if (s) sweep = s;
    if (created_at !== undefined && created_at !== null) {
      const r = sweepCreatedAt(created_at);
      if ("error" in r) errors.push({ where: "sweep (created_at)", message: r.error });
      else sweptAt = r.value;
    }
  }

  for (const items of [cities, concerts, watch]) {
    const seen = new Map<string, string>();
    for (const it of items) {
      const prev = seen.get(it.slug as string);
      if (prev) errors.push({ where: `${it.__where} (slug)`, message: `duplicate of ${prev} in this request` });
      else seen.set(it.slug as string, it.__where as string);
    }
  }

  if (errors.length) return fail();

  // 2. Database checks and writes, serialized across concurrent ingests.
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(728190334202)");

    const existingConcerts = await loadExisting(client, "concerts", "slug, date, end_date, city", [
      ...concerts.map((c) => c.slug as string),
      ...hide,
    ]);
    const existingWatch = await loadExisting(client, "watch_items", "slug, city", watch.map((w) => w.slug as string));

    // Cities: every city referenced must exist already or be created in this request.
    const referenced = new Set<string>([
      ...concerts.map((c) => c.city as string | undefined),
      ...watch.map((w) => w.city as string | undefined),
      ...((sweep.cities as string[] | undefined) ?? []),
    ].filter((c): c is string => typeof c === "string"));
    const existingCities = await loadExisting(client, "cities", "slug", [
      ...cities.map((c) => c.slug as string),
      ...referenced,
    ]);
    const incomingCities = new Set(cities.map((c) => c.slug as string));
    for (const c of cities) {
      if (!existingCities.has(c.slug as string)) {
        for (const k of CITY_NEW_REQUIRED) {
          if (c[k] === undefined) errors.push({ where: `${c.__where} (${k})`, message: "required for a new city" });
        }
      }
    }
    const unknownCity = (slug: unknown) =>
      typeof slug === "string" && !existingCities.has(slug) && !incomingCities.has(slug);
    for (const it of [...concerts, ...watch]) {
      if (unknownCity(it.city)) {
        errors.push({
          where: `${it.__where} (city)`,
          message: `no city "${it.city}"; add it under "cities" with a name and timezone`,
        });
      }
    }
    ((sweep.cities as string[] | undefined) ?? []).forEach((c, i) => {
      if (unknownCity(c)) errors.push({ where: `sweep (cities[${i}])`, message: `no city "${c}"` });
    });

    for (const c of concerts) {
      const prev = existingConcerts.get(c.slug as string);
      if (!prev) {
        for (const k of CONCERT_NEW_REQUIRED) {
          if (c[k] === undefined) errors.push({ where: `${c.__where} (${k})`, message: "required for a new concert" });
        }
      }
      const date = (c.date ?? prev?.date) as string | undefined;
      const end = (c.end_date !== undefined ? c.end_date : prev?.end_date) as string | null | undefined;
      if (date && end && end < date) {
        errors.push({ where: `${c.__where} (end_date)`, message: `must not be before date (${date})` });
      }
    }
    for (const w of watch) {
      if (!existingWatch.has(w.slug as string)) {
        for (const k of WATCH_NEW_REQUIRED) {
          if (w[k] === undefined) errors.push({ where: `${w.__where} (${k})`, message: "required for a new watch item" });
        }
      }
    }
    const incoming = new Set(concerts.map((c) => c.slug));
    hide.forEach((s, i) => {
      if (!existingConcerts.has(s) && !incoming.has(s)) errors.push({ where: `hide[${i}]`, message: `no concert with slug ${s}` });
    });

    if (errors.length) {
      await client.query("ROLLBACK");
      return fail();
    }

    const counts = zeroCounts();
    for (const c of cities) {
      const exists = existingCities.has(c.slug as string);
      await write(client, "cities", CITY_FIELDS, c, exists, []);
      counts.cities[exists ? "updated" : "inserted"]++;
    }
    for (const c of concerts) {
      const exists = existingConcerts.has(c.slug as string);
      await write(client, "concerts", CONCERT_FIELDS, c, exists, ["last_seen_at"]);
      counts.concerts[exists ? "updated" : "inserted"]++;
    }
    for (const w of watch) {
      const exists = existingWatch.has(w.slug as string);
      await write(client, "watch_items", WATCH_FIELDS, w, exists, []);
      counts.watch[exists ? "updated" : "inserted"]++;
    }
    if (hide.length) {
      const r = await client.query("UPDATE concerts SET hidden = true, updated_at = now() WHERE slug = ANY($1)", [hide]);
      counts.hidden = r.rowCount ?? 0;
    }
    // The cities this sweep covered: those named in sweep.cities plus every
    // city a concert or watch item in it belongs to.
    const covered = new Set<string>((sweep.cities as string[] | undefined) ?? []);
    for (const c of concerts) covered.add((c.city ?? existingConcerts.get(c.slug as string)?.city) as string);
    for (const w of watch) covered.add((w.city ?? existingWatch.get(w.slug as string)?.city) as string);
    await client.query(
      `INSERT INTO sweeps (source, concerts_seen, notes, cities, created_at)
       VALUES ($1, $2, $3, $4, COALESCE($5::timestamptz, now()))`,
      [sweep.source ?? null, concerts.length, sweep.notes ?? null, [...covered].sort(), sweptAt],
    );
    await client.query("COMMIT");
    return { ok: true, counts };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function loadExisting(client: PoolClient, table: string, cols: string, slugs: string[]) {
  const map = new Map<string, Row>();
  if (!slugs.length) return map;
  const { rows } = await client.query(`SELECT ${cols} FROM ${table} WHERE slug = ANY($1) FOR UPDATE`, [slugs]);
  for (const r of rows) map.set(r.slug, r);
  return map;
}

/** Insert a new row, or update only the keys present on an existing one. */
async function write(
  client: PoolClient,
  table: string,
  fields: Record<string, Field>,
  item: Row,
  exists: boolean,
  touchOnUpdate: string[],
): Promise<void> {
  const keys = Object.keys(item).filter((k) => k in fields);
  const params: unknown[] = [];
  const value = (k: string) => {
    if (item[k] === null && fields[k].hasDefault) return "DEFAULT";
    // jsonb columns take JSON text; pg would send a JS array as a Postgres array.
    params.push(fields[k].kind === "sources" ? JSON.stringify(item[k]) : item[k]);
    return `$${params.length}`;
  };
  if (!exists) {
    const values = keys.map(value);
    await client.query(`INSERT INTO ${table} (${keys.join(", ")}) VALUES (${values.join(", ")})`, params);
    return;
  }
  const sets = keys
    .filter((k) => k !== "slug")
    .map((k) => `${k} = ${value(k)}`)
    .concat(["updated_at = now()", ...touchOnUpdate.map((k) => `${k} = now()`)]);
  params.push(item.slug);
  await client.query(`UPDATE ${table} SET ${sets.join(", ")} WHERE slug = $${params.length}`, params);
}
