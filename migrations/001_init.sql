-- Concerts: one row per listing. A run of the same program is one row (date .. end_date).
CREATE TABLE concerts (
  id              bigserial PRIMARY KEY,
  slug            text NOT NULL UNIQUE,
  date            date NOT NULL,
  end_date        date,
  time            time,
  time_note       text,
  title           text NOT NULL,
  url             text,
  venue           text,
  city            text NOT NULL DEFAULT 'CDMX' CHECK (city IN ('CDMX', 'Cuernavaca')),
  label           text,
  tone            text NOT NULL DEFAULT 'b' CHECK (tone IN ('a', 'b', 'c')),
  tags            text[] NOT NULL DEFAULT '{}',
  free            boolean NOT NULL DEFAULT false,
  program         text,
  price           text,
  also            text,
  on_sale         text NOT NULL DEFAULT 'unknown'
                  CHECK (on_sale IN ('on_sale', 'not_yet', 'low', 'sold_out', 'unknown')),
  on_sale_date    date,
  ticket_url      text,
  ticket_vendor   text,
  emphasis        smallint NOT NULL DEFAULT 1 CHECK (emphasis IN (0, 1)),
  featured_rank   smallint,
  featured_label  text,
  featured_title  text,
  featured_blurb  text,
  featured_why    text,
  source          text,
  hidden          boolean NOT NULL DEFAULT false,
  first_seen_at   timestamptz NOT NULL DEFAULT now(),
  last_seen_at    timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR end_date >= date)
);

CREATE INDEX concerts_last_day_idx ON concerts ((COALESCE(end_date, date))) WHERE NOT hidden;
CREATE INDEX concerts_tags_idx ON concerts USING gin (tags);
CREATE INDEX concerts_featured_idx ON concerts (featured_rank) WHERE featured_rank IS NOT NULL;

-- Ticket states that change without the concert changing.
CREATE TABLE watch_items (
  id          bigserial PRIMARY KEY,
  slug        text NOT NULL UNIQUE,
  kind        text NOT NULL CHECK (kind IN ('none', 'soon', 'low', 'new')),
  tag         text NOT NULL,
  title       text NOT NULL,
  url         text,
  body        text,
  when_text   text,
  expires_on  date,
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- One row per successful ingest.
CREATE TABLE sweeps (
  id             bigserial PRIMARY KEY,
  source         text,
  concerts_seen  integer NOT NULL DEFAULT 0,
  notes          text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX sweeps_created_at_idx ON sweeps (created_at DESC);
