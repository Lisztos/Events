import pg from "pg";

// Return date (1082) and time (1083) columns as plain strings so a server in
// another timezone can never shift a concert by a day.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1083, (v) => v);

const g = globalThis as unknown as { __pgPool?: pg.Pool };

export function pool(): pg.Pool {
  if (!g.__pgPool) {
    g.__pgPool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
    // An idle client can lose its connection (for example when Postgres restarts).
    // Without a listener that error is uncaught; the pool drops the client and
    // opens a fresh one on the next query.
    g.__pgPool.on("error", (err) => {
      console.error("[db] idle client error:", err.message);
    });
  }
  return g.__pgPool;
}
