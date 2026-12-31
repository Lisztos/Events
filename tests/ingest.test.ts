// Validation only: every payload here fails before ingest() touches the database.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ingest } from "../lib/ingest.ts";

async function errorsFor(body: unknown) {
  const r = await ingest(body);
  assert.equal(r.ok, false);
  return r.ok ? [] : r.errors.map((e) => `${e.where}: ${e.message}`);
}

test("cities: an unknown time zone is rejected", async () => {
  const e = await errorsFor({ cities: [{ slug: "berlin", name: "Berlin", timezone: "Europe/Berlinn" }] });
  assert.match(e.join("\n"), /cities\[0\] \(timezone\): must be an IANA time zone/);
});

test("cities: reserved slugs are rejected", async () => {
  const e = await errorsFor({ cities: [{ slug: "api", name: "API", timezone: "UTC" }] });
  assert.match(e.join("\n"), /cities\[0\] \(slug\): "api" is reserved/);
  const c = await errorsFor({ cities: [{ slug: "cities", name: "Cities", timezone: "UTC" }] });
  assert.match(c.join("\n"), /"cities" is reserved/);
  const p = await errorsFor({ cities: [{ slug: "privacy", name: "Privacy", timezone: "UTC" }] });
  assert.match(p.join("\n"), /"privacy" is reserved/);
});

test("cities: sources must be name and url pairs", async () => {
  const e = await errorsFor({
    cities: [{ slug: "berlin", name: "Berlin", timezone: "Europe/Berlin", sources: [{ name: "X", url: "ftp://x" }] }],
  });
  assert.match(e.join("\n"), /cities\[0\] \(sources\)/);
});

test("cities: duplicate slugs in one request are rejected", async () => {
  const c = { slug: "berlin", name: "Berlin", timezone: "Europe/Berlin" };
  const e = await errorsFor({ cities: [c, c] });
  assert.match(e.join("\n"), /cities\[1\] \(slug\): duplicate of cities\[0\]/);
});

test("concerts: city must be a slug and cannot be null", async () => {
  const e = await errorsFor({
    concerts: [
      { date: "2027-01-20", title: "A", city: "Ciudad de México" },
      { date: "2027-01-21", title: "B", city: null },
    ],
  });
  assert.match(e.join("\n"), /concerts\[0\] \(city\): must be a city slug/);
  assert.match(e.join("\n"), /concerts\[1\] \(city\): cannot be null/);
});

test("sweep: cities must be a list of slugs", async () => {
  const e = await errorsFor({ sweep: { source: "t", cities: "cdmx" } });
  assert.match(e.join("\n"), /sweep \(cities\): must be an array of city slugs/);
});

test("watch: image_url must be a web address", async () => {
  const e = await errorsFor({ watch: [{ slug: "gala", city: "berlin", image_url: "javascript:alert(1)" }] });
  assert.match(e.join("\n"), /watch\[0\] \(image_url\)/);
});
