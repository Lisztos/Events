-- Per-city sweep instructions: which venues to read and what to look for.
-- Returned by GET /api/cities so the sweep prompt can stay the same for every city.
ALTER TABLE cities ADD COLUMN guide text;
