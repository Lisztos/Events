// Applies migrations/*.sql in filename order. Runs before the server starts
// (see docker-entrypoint.sh). Safe to run from several instances at once:
// the whole run holds a Postgres advisory lock. Waits for Postgres to boot.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const LOCK_KEY = 728_190_334_201; // arbitrary, unique to this app
const MAX_WAIT_MS = Number(process.env.MIGRATE_MAX_WAIT_MS ?? 120_000);
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = process.env.MIGRATIONS_DIR ?? path.resolve(here, "../migrations");

const log = (msg) => console.log(`[migrate] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  const started = Date.now();
  let delay = 500;
  for (let attempt = 1; ; attempt++) {
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    try {
      await client.connect();
      await client.query("SELECT 1");
      return client;
    } catch (err) {
      await client.end().catch(() => {});
      if (Date.now() - started > MAX_WAIT_MS) throw err;
      log(`database not ready (attempt ${attempt}: ${err.code ?? err.message}); retrying in ${delay} ms`);
      await sleep(delay);
      delay = Math.min(delay * 2, 5000);
    }
  }
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  const client = await connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [LOCK_KEY]);
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const { rows } = await client.query("SELECT version FROM schema_migrations");
    const done = new Set(rows.map((r) => r.version));
    const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
    let applied = 0;
    for (const file of files) {
      if (done.has(file)) continue;
      const sql = await readFile(path.join(dir, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", [file]);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw new Error(`${file}: ${err.message}`);
      }
      log(`applied ${file}`);
      applied++;
    }
    log(applied ? `${applied} migration(s) applied` : `up to date (${files.length} already applied)`);
  } finally {
    await client.query("SELECT pg_advisory_unlock($1)", [LOCK_KEY]).catch(() => {});
    await client.end();
  }
}

main().catch((err) => {
  console.error(`[migrate] failed: ${err.message}`);
  process.exit(1);
});
