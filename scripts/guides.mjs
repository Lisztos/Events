#!/usr/bin/env node
// Builds an ingest file that updates every city's sweep guide from guides/<slug>.md.
//   node scripts/guides.mjs > sweeps/guides.json && scripts/push.sh sweeps/guides.json
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "guides");
const cities = readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map((f) => ({ slug: f.slice(0, -3), guide: readFileSync(join(dir, f), "utf8").trim() }));

const tooLong = cities.filter((c) => c.guide.length > 20000);
if (tooLong.length) {
  console.error(`over 20000 characters: ${tooLong.map((c) => c.slug).join(", ")}`);
  process.exit(1);
}

const body = { sweep: { source: "admin", notes: "Updated city sweep guides." }, cities };
process.stdout.write(JSON.stringify(body, null, 2) + "\n");
