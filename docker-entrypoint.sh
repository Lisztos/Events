#!/bin/sh
# Apply pending migrations (waits for Postgres, holds an advisory lock), then
# hand PID 1 to the Next.js server.
set -e
node scripts/migrate.mjs
exec node server.js
