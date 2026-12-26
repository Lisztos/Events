-- Cities. Each listing belongs to one; dates and times are local to the city's
-- time zone (an IANA name such as America/Mexico_City or Europe/Berlin).
CREATE TABLE cities (
  slug        text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text NOT NULL,
  region      text,
  timezone    text NOT NULL,
  -- [{"name": "...", "url": "https://..."}], shown in the page footer.
  sources     jsonb NOT NULL DEFAULT '[]',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO cities (slug, name, region, timezone, sources) VALUES
  ('cdmx', 'Ciudad de México', 'México', 'America/Mexico_City', '[
    {"name": "Palacio de Bellas Artes", "url": "https://palacio.inba.gob.mx/cartelera"},
    {"name": "Música UNAM", "url": "https://musica.unam.mx/calendario"},
    {"name": "Orquesta Sinfónica Nacional", "url": "https://osn.inba.gob.mx/temporada/actual"},
    {"name": "Sinfónica de Minería", "url": "https://mineria.org.mx/"},
    {"name": "OFCM (Ticketmaster)", "url": "https://www.ticketmaster.com.mx/sala-silvestre-revueltas-boletos-mexico/venue/500903"}
  ]'),
  ('cuernavaca', 'Cuernavaca', 'Morelos, México', 'America/Mexico_City', '[
    {"name": "Teopanzolco (Boletia)", "url": "https://boletia.com/billboards/centro-cultural-teopanzolco"}
  ]');

-- Concerts: city becomes a reference to cities.slug.
ALTER TABLE concerts DROP CONSTRAINT concerts_city_check;
ALTER TABLE concerts ALTER COLUMN city DROP DEFAULT;
UPDATE concerts SET city = lower(city);
ALTER TABLE concerts
  ADD CONSTRAINT concerts_city_fkey FOREIGN KEY (city) REFERENCES cities (slug) ON UPDATE CASCADE;
CREATE INDEX concerts_city_idx ON concerts (city);

-- Watch items belong to a city too. Existing ones were all about Mexico City.
ALTER TABLE watch_items ADD COLUMN city text;
UPDATE watch_items SET city = 'cdmx';
ALTER TABLE watch_items ALTER COLUMN city SET NOT NULL;
ALTER TABLE watch_items
  ADD CONSTRAINT watch_items_city_fkey FOREIGN KEY (city) REFERENCES cities (slug) ON UPDATE CASCADE;

-- Sweeps record which cities they covered, so each city has its own "last sweep".
ALTER TABLE sweeps ADD COLUMN cities text[] NOT NULL DEFAULT '{}';
UPDATE sweeps SET cities = '{cdmx,cuernavaca}';
CREATE INDEX sweeps_cities_idx ON sweeps USING gin (cities);
