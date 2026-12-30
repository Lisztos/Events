import assert from "node:assert/strict";
import { test } from "node:test";
import { FILTERS, filterSql, matchesFilter, parseFilter } from "../lib/filters.ts";

const hits = (tags: string[], free = false) =>
  FILTERS.filter((f) => f.key && matchesFilter(f, { tags, free })).map((f) => f.key);

test("matchesFilter: each kind of event lands in its own filter", () => {
  assert.deepEqual(hits(["jazz", "piano"]), ["jazz", "piano"]);
  assert.deepEqual(hits(["theater"]), ["theater"]);
  assert.deepEqual(hits(["opera"]), ["classical", "opera"]);
  assert.deepEqual(hits(["festival"], true), ["festival", "libre"]);
  assert.deepEqual(hits([]), []);
});

test("parseFilter: older links keep working, unknown keys show everything", () => {
  assert.equal(parseFilter("orq"), "orq");
  assert.equal(parseFilter("cam"), "cam");
  assert.equal(parseFilter("nope"), "");
});

test("filterSql", () => {
  assert.equal(filterSql(""), "TRUE");
  assert.equal(filterSql("libre"), "(c.free)");
  assert.equal(filterSql("jazz"), "(c.tags && ARRAY['jazz'])");
});
