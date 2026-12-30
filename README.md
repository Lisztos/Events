# Adrian’s List

A digest of handpicked events by city: jazz, theater, classical music, festivals and anything else
worth going out for. Every listing links to the venue and, where there is one, straight to the ticket
page. It started with Mexico City and Cuernavaca; a sweep can add any city, in any time zone.

The database and API call every event a "concert", whatever its kind.

The site does not scrape anything itself. A scheduled sweep reads the venue calendars, builds a JSON
file and posts it to the site. The site validates it, stores it in Postgres and serves it as a web
page, a calendar feed and a JSON API.

## How it works

```
sweep (scheduled)  ──POST /api/ingest──▶  Next.js app  ──▶  Postgres
                     Bearer token                │
                                                 ├──▶  /<city>        web page per city
                                                 ├──▶  /calendar.ics  calendar feed
                                                 └──▶  /api/...       JSON
```

- **Ingest** (`lib/ingest.ts`): validates every field, then writes everything in one transaction.
  Any error rejects the whole request, so a bad sweep never half-applies. Omitted fields keep their
  stored value and `null` clears them.
- **Cities** (`cities` table): each has a slug, a name, an optional region, an IANA time zone and a
  list of source links. Sweeps create and update them through the same ingest endpoint.
- **City page** (`app/[city]/page.tsx`): the next 30 days by month, a "Further out" section, up to
  five featured events, ticket alerts, filters by kind (jazz, theater, classical and more; only
  those with results are shown) and a city switcher. It warns when that city's last sweep is more
  than 10 days old.
- **City picker** (`app/page.tsx`): `/` lists the cities. A visitor can make one their default;
  it is kept in a cookie and `/` then opens it directly. `/?choose` always shows the picker.
  Each city is a square with its name over a photo from `public/cities/`. Add the photo and its
  credit to `lib/city-photos.ts`; a city without one gets a plain dark square.
- **Dates**: concert dates and times are local to their city, and "today" is computed in each
  city's time zone (`lib/dates.ts`). The calendar feed writes times in UTC, so one feed can mix
  cities. Past concerts stay in the database and drop off the pages automatically.

## Endpoints

| Path | Method | Notes |
|---|---|---|
| `/` | GET | City picker, or a redirect to the visitor's default city. |
| `/<city>` | GET | A city's page. `?f=piano`, `orq`, `cam`, `opera` or `libre` filters it. |
| `/calendar.ics` | GET | iCalendar feed. `?city=<slug>` for one city (default: all); `?f=` too. |
| `/api/cities` | GET | Cities with time zones and upcoming counts. |
| `/api/concerts` | GET | Upcoming concerts as JSON; takes `?city=` and `?f=`. |
| `/prefs/city` | POST | Form post that saves or clears the default city cookie. |
| `/api/health` | GET | `{"ok":true}` when the database answers. Used by the Docker healthcheck. |
| `/api/ingest` | POST | Writes a sweep. Requires `Authorization: Bearer <ADMIN_TOKEN>`. |

The JSON format for `/api/ingest`, its validation rules, its responses and the prompt used for the
scheduled sweep are documented in [SWEEP.md](SWEEP.md).

## Stack

- Next.js 16 (App Router, standalone output), React 19, TypeScript
- Postgres through `pg`, with plain SQL and no ORM
- Node 22 or later

## Configuration

Copy `.env.example` to `.env` and fill it in. `.env` is ignored by git.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string. |
| `ADMIN_TOKEN` | yes | Bearer token for `/api/ingest`. Generate with `openssl rand -hex 32`. |
| `SITE_URL` | no | Public URL, used for Open Graph tags and calendar event IDs. |
| `DOCKER_NETWORK` | Docker | Existing network the Postgres container is on. |
| `PROXY_NETWORK` | Docker | Existing network the reverse proxy is on. Default `server_network`. |
| `APP_PORT` | Docker | Host port bound on 127.0.0.1. Default `3100`. |

## Running locally

You need a Postgres database you can reach.

```sh
npm ci
export DATABASE_URL=postgres://user:password@localhost:5432/events
export ADMIN_TOKEN=$(openssl rand -hex 32)
npm run migrate     # applies migrations/*.sql
npm run dev         # http://localhost:3000
```

Load the seed data (mostly past events, kept for reference):

```sh
SITE_URL=http://localhost:3000 scripts/push.sh sweeps/seeds.json
```

`npm test` runs the unit tests (time zone conversion and ingest validation; no database
needed). `npm run typecheck` runs the TypeScript compiler.

## Deploying with Docker

`docker-compose.yml` runs only the app. It expects Postgres to be running already in its own
container, and joins two existing Docker networks: the database's (`DOCKER_NETWORK`) and the
reverse proxy's (`PROXY_NETWORK`).

```sh
cp .env.example .env    # then fill it in
docker compose up -d --build
```

- Migrations run automatically on every start, before the server (`docker-entrypoint.sh`). The
  migration script waits for Postgres and holds an advisory lock, so several instances can start
  at once.
- Point the reverse proxy at `http://events:3000`. The app is also bound to
  `127.0.0.1:${APP_PORT}` on the host for local checks.
- The container runs as a non-root user and reports health through `/api/health`.
- After changing `.env`, run `docker compose up -d` again. A plain `docker restart` keeps the old
  environment.

## Posting a sweep

```sh
SITE_URL=https://your-site.example ADMIN_TOKEN=... scripts/push.sh sweeps/2026-12-23.json
```

The script prints the response and exits non-zero on failure. On a validation error nothing is
written, and the response lists each problem with its location in the file. Sweep files are kept
in `sweeps/` as a record of what was posted.

## Project layout

```
app/            pages and API routes
components/     page sections (concert row, featured, ticket watch)
lib/            database, ingest validation, queries, dates and time zones, iCalendar,
                inline markup, the default city cookie
migrations/     SQL migrations, applied in filename order
scripts/        migrate.mjs (migrations), push.sh (post a sweep), guides.mjs (guides to JSON)
guides/         per-city sweep instructions, one <slug>.md per city
sweeps/         sweep files that have been posted
tests/          unit tests; fixtures/ holds sample ingest payloads
SWEEP.md        sweep JSON format and the sweep prompt
```
