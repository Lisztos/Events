# Sweep: prompt and JSON format

How the scheduled sweep (Claude Desktop) collects events and posts them to the site.

- Endpoint: `POST <SITE_URL>/api/ingest`
- Auth: `Authorization: Bearer <ADMIN_TOKEN>` (the value of `ADMIN_TOKEN` in `.env`)
- Content type: `application/json`, at most 5 MB

Never put the token in a sweep file or commit it.

## JSON structure

One object with five optional keys: `sweep`, `cities`, `concerts`, `watch`, `hide`. Unknown keys
anywhere are rejected, and any error rejects the whole request (nothing is written).

```json
{
  "sweep": {
    "source": "claude-desktop",
    "cities": ["cdmx", "cuernavaca"],
    "notes": "Sources that failed or were skipped, anything odd."
  },
  "cities": [
    {
      "slug": "berlin",
      "name": "Berlin",
      "region": "Deutschland",
      "timezone": "Europe/Berlin",
      "sources": [
        {
          "name": "Berliner Philharmoniker",
          "url": "https://www.berliner-philharmoniker.de/konzerte/kalender/"
        }
      ]
    }
  ],
  "concerts": [
    {
      "slug": "2026-12-05-ofcm-mesias",
      "date": "2026-12-05",
      "end_date": null,
      "time": "19:00",
      "time_note": null,
      "title": "OFCM: Handel, *El Mesías*",
      "url": "https://venue.example/event-page",
      "venue": "Sala Silvestre Revueltas, Ollin Yoliztli",
      "city": "cdmx",
      "label": "Orchestra and choir",
      "tone": "a",
      "tags": ["orchestral", "choral"],
      "free": false,
      "program": "Handel, *Messiah*. Soloists and conductor.",
      "price": "$200-$600",
      "also": "+ Sun 6 · 12:30",
      "on_sale": "on_sale",
      "on_sale_date": null,
      "ticket_url": "https://www.ticketmaster.com.mx/event/...",
      "ticket_vendor": "Ticketmaster",
      "emphasis": 1,
      "featured_rank": 1,
      "featured_label": "Orchestra and choir",
      "featured_title": null,
      "featured_blurb": "One or two sentences on what it is.",
      "featured_why": "**Why it matters:** the reason it leads the page.",
      "source": "ticketmaster"
    }
  ],
  "watch": [
    {
      "slug": "ofcm-mesias-venta",
      "city": "cdmx",
      "kind": "soon",
      "tag": "On sale 28 Nov, 11:00",
      "title": "OFCM: *El Mesías*",
      "url": "https://www.ticketmaster.com.mx/event/...",
      "image_url": "https://www.example.com/preview.jpg",
      "body": "What changed and what to do about it.",
      "when_text": "Sat 5 Dec · 19:00 · Sala Silvestre Revueltas",
      "expires_on": "2026-12-05"
    }
  ],
  "hide": ["slug-of-a-cancelled-concert"]
}
```

### Field rules

Cities:

- `slug`: lowercase letters, digits and single hyphens. It is the city's address on the site
  (`/berlin`) and what concerts refer to. `api`, `calendar`, `cities` and
  `privacy` are reserved.
- `name` and `timezone` are required for a new city. `timezone` is an IANA name such as
  `America/Mexico_City`, `Europe/Berlin` or `America/New_York`. Dates and times of the city's
  concerts are local to it, and "today" on its page follows it.
- `region` (optional) is shown after the name, such as "Morelos, Mexico".
- `sources` (optional) is a list of `{ "name", "url" }` shown in the page footer. Sending it
  replaces the whole list.
- `guide` (optional) is plain text, max 20,000 characters: the sweep instructions for the city
  (which venues to read and what to look for). It is not shown on the page; the sweep reads it
  from `GET /api/cities`. The guides live in `guides/<slug>.md`; after editing one, run
  `node scripts/guides.mjs > /tmp/guides.json` and post that file.
- Existing cities: `cdmx` (Mexico City), `cuernavaca` and `basel`.
  `GET /api/cities` lists them all.

Concerts and watch items:

- `slug`: lowercase letters, digits and single hyphens, max 120 characters. It is the identity:
  the same slug updates a concert, a new slug inserts one. If omitted, it is derived from
  `date` and `title`.
- `date`, `end_date`, `on_sale_date`, `expires_on`: `YYYY-MM-DD`. `end_date` must not be
  before `date`.
- `time`: `HH:MM`, 24 h, local to the concert's city. Use `time_note` (free text, such as "en curso")
  when there is no single time.
- `title`: required for a new concert, together with `date`.
- `city`: the slug of an existing city, or of one created under `cities` in the same request.
  Required for new concerts and watch items. Matched case-insensitively, so `"CDMX"` works.
- `tone`: `"a"`, `"b"` or `"c"`. Still accepted, but the page no longer shows it.
- `tags`: lowercase hyphenated strings. The page filters use `jazz`, `theater`, `dance`, `festival`,
  `piano`, `piano-concerto`, `orchestral`, `chamber`, `recital`, `opera`, `choral`, `early` and
  `contemporary`; `cervantino` adds a chip. Others are allowed.
- `on_sale`: `on_sale`, `not_yet`, `low`, `sold_out` or `unknown`.
- `emphasis`: `1` for a normal row, `0` for a minor one.
- `featured_rank`: integer 1 to 99, or `null` for not featured. The page marks them as
  picks, in date order, and shows `featured_why`.
- `url`, `ticket_url`: `http` or `https` only. The ticket link is shown separately when it
  differs from `url`.
- Watch `kind`: `none` (listed, no sale yet), `soon`, `low` or `new`. The page shows a
  label for the first three, and `tag` is only shown for `soon`. `kind`, `tag` and `title` are
  required for a new watch item. Send `"active": false` to switch one off.
- `image_url` (concerts and watch items): optional picture, loaded straight from the event's own
  site and not copied. An event without one gets a tile with its date.
- Text fields: max 5,000 characters. `*italic*`, `**bold**` and `[text](https://url)` render in
  `title`, `program`, the `featured_*` texts and the watch `title` and `body`.

### Behaviour to keep in mind

- **Updates are partial.** An omitted field keeps its stored value; `null` clears it.
- **Nothing is removed automatically.** A cancelled concert stays until its slug is in `hide`;
  a featured concert stays featured until its `featured_rank` is set to `null`; a watch item stays
  until `expires_on` passes or it is sent with `"active": false`.
- **`hide` fails on an unknown slug**, and takes the whole request down with it.
- **Each city has its own "last sweep".** A sweep covers the cities its concerts and watch items
  belong to, plus any listed in `sweep.cities`. List every city you checked there, even one with
  no changes, so its page does not show the stale warning. Requests with `"source": "admin"` are
  manual edits and do not count as a sweep.
- **There is no read endpoint for watch items.** `GET /api/concerts` returns upcoming, visible
  concerts only, so every watch item needs an `expires_on`.

### Responses

- `200` with `"ok": true` and counts: written.
- `422`: validation failed, nothing written. `errors` lists each problem as
  `{ "where", "message" }`.
- `400`: the body is not valid JSON.
- `401`: wrong or missing token. `503`: `ADMIN_TOKEN` is not set on the server.
- `413`: body over 5 MB.

## Prompt

Replace `<SITE_URL>` and `<ADMIN_TOKEN>` before using it.

```text
You maintain Adrian's List, a site of curated events by city: things its owner would
love to go to, such as jazz, theater, classical music and festivals. The JSON
calls every event a "concert", whatever its kind. On each run, sweep every
city, build one JSON file, and POST it to the site.

STEP 1: Read what the site already has
GET <SITE_URL>/api/cities
GET <SITE_URL>/api/concerts
Keep the list of cities (slug, name, timezone, sources, guide) and of existing
concerts and their slugs. You will reuse those slugs.

STEP 2: Sweep the sources
Cover from today to about 90 days ahead. Dates and times are always local to
the concert's city.
Sweep every city from Step 1. For each one, follow its "guide": it says which
venues to read, what to look for, how the sources list repeat dates, and
which "source" value to use. Read the pages listed in the guide and in the
city's "sources". If a city has no guide, read its sources and apply the
rules below.
Include events worth going out for: jazz, theater, dance, classical music of
every kind (piano, orchestral, chamber, opera, choral, early, contemporary),
festivals, and other cultural events that stand out. This is a curated list,
not a full calendar: skip pop and arena shows, tribute and candlelight shows,
club nights, and trade or business events. A city's guide can widen or narrow
this; the guide wins.
Only include what you actually read on a source page in this run. Never invent
or guess a date, time, price, URL or ticket status; leave the field out instead.

STEP 3: Build the JSON
Top-level keys: "sweep", "concerts", "watch", "hide". No other keys anywhere.

Concerts
- One entry per program. A run of the same program on consecutive days is one
  entry with "date" and "end_date". Scattered repeat dates go in "also" as
  short text, for example "+ Sun 6 · 12:30".
- slug: if the concert is already on the site, reuse its slug exactly, even if
  the title or date changed. For a new concert use
  <date>-<short-name>, lowercase letters, digits and single hyphens only.
- Always send: slug, date, title, venue, city, label, tone, tags, free, source.
  Send when known: end_date, time (HH:MM 24 h) or time_note, url, program,
  price, also, on_sale, on_sale_date, ticket_url, ticket_vendor.
- city is the slug of the city the concert is in, from Step 1. Dates and
  times are local to that city.
- Write everything the page shows in English, including labels, extra dates and
  prices. Translate descriptive titles ("violín y piano" becomes "violin and
  piano"), but keep names of venues, ensembles and works as they are.
- label is a short category: Solo piano, Piano and orchestra, Orchestral,
  Orchestra and choir, Chamber, Recital, Opera, Early music, Contemporary,
  Choral, Jazz, Theater, Dance, Festival, Film, Exhibition.
- tone: "a" for major events, "b" for normal ones, "c" for minor listings.
- tags: use jazz, theater, dance, festival, piano, piano-concerto, orchestral,
  chamber, recital, opera, choral, early, contemporary where they apply (the
  site filters depend on them); add film, exhibition, screening, visiting as
  needed. Every event of a festival gets "festival" as well as its own kind. A piano concerto gets
  ["piano-concerto", "piano", "orchestral"].
- on_sale: "on_sale", "not_yet", "low", "sold_out" or "unknown". Use "unknown"
  unless the ticket page shows the state. With "not_yet", add on_sale_date if
  it is published.
- url is the venue or organiser page; ticket_url is the direct purchase page.
- image_url: for emphasis 1 only, the preview image the event's page publishes
  (its og:image tag), as a full https URL. Omit it if the page has none, or if
  it is a logo, a poster full of text, or the same image on every event.
- emphasis: 1 normally, 0 for minor listings.
- program: one to three sentences in English: works, performers, conductor,
  or for theater the play, director and language.
  Translate from the source language. Use *italics* for work titles.
- source: the value the city's guide gives for that source, otherwise
  "other".

Featured (up to 5, per city)
- For each city, pick the up to five most worthwhile events in its next 30
  days, whatever their kind, and mix kinds when the quality allows. Give them
  featured_rank 1 to 5, featured_blurb (what it is) and featured_why (why it
  leads, starting with "**Why it matters:**").
- For every concert on the site that has a featured_rank and is not in your
  new top five, send its slug with "featured_rank": null.

Watch (ticket alerts)
- Each item belongs to one city: set "city" the same way as for concerts.
- Add an item for: a sale opening soon (kind "soon"), low availability
  ("low"), listed but not yet on sale ("none"), or something notable that is
  new in this sweep ("new").
- Use "low" only when the event's own page or its ticket page says so in this
  run ("few tickets left", "Restkarten", "wenige Plätze", "últimos boletos",
  or a seat map that is almost full). Never infer it from demand or from how
  soon the event is. When the page no longer says so, change the kind.
- Each item: slug (stable, descriptive), kind, tag (short, in English; for
  "soon" it says when, for example "On sale 28 Nov, 11:00"), title, url,
  image_url, body, when_text (in English, for example "11 to 17 Jan · KKL
  Luzern"), and always expires_on (the concert date, or the day the alert
  stops being useful).
- image_url: the preview image the event's page publishes (its og:image tag),
  as a full https URL. If there is none, use the event's main picture or poster
  from its official site. Never use a logo or an image from another site. Omit
  it if nothing fits.

Hide
- "hide" lists slugs of concerts already on the site that are now cancelled or
  were duplicates. Only use slugs returned in Step 1. A concert merely missing
  from a source page is not proof of cancellation; mention it in sweep.notes
  instead.

Sweep
- "sweep": { "source": "claude-desktop", "cities": [<slugs of every city
  you swept>], "notes": "<sources that failed or were unreachable, anything
  uncertain>" }. Do not send created_at.

New cities
- Only when asked to cover a city that is not in Step 1: add it under
  "cities" with slug, name, region, timezone (IANA name, e.g. Europe/Berlin),
  its sources and a guide written the same way as the existing ones, in the
  same request as its first concerts.

STEP 4: Post it
POST <SITE_URL>/api/ingest
Authorization: Bearer <ADMIN_TOKEN>
Content-Type: application/json
Body: the JSON file.

STEP 5: Check the result
- 200 with "ok": true: done. Report the inserted, updated and hidden counts.
- 422: nothing was written. The response lists each error as
  { "where", "message" }. Fix exactly those entries and post again, at most
  three attempts.
- 401 or 503: the token is wrong or missing. Stop and report it; do not retry.
- If a source could not be read, still post what you have and say so in
  sweep.notes. If no source could be read, do not post at all.
```
