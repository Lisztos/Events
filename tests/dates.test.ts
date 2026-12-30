import assert from "node:assert/strict";
import { test } from "node:test";
import { isValidTimeZone, longDate, monthHeading, shortDate, todayIn, weekday, zonedToUtc } from "../lib/dates.ts";

test("zonedToUtc: Mexico City has a fixed UTC-6 offset", () => {
  assert.equal(zonedToUtc("2027-01-20", "20:00", "America/Mexico_City").toISOString(), "2027-01-21T02:00:00.000Z");
  assert.equal(zonedToUtc("2027-07-20", "20:00", "America/Mexico_City").toISOString(), "2027-07-21T02:00:00.000Z");
});

test("zonedToUtc: Berlin follows daylight saving time", () => {
  assert.equal(zonedToUtc("2027-01-20", "19:30", "Europe/Berlin").toISOString(), "2027-01-20T18:30:00.000Z");
  assert.equal(zonedToUtc("2027-07-20", "19:30", "Europe/Berlin").toISOString(), "2027-07-20T17:30:00.000Z");
});

test("zonedToUtc: the day of a DST change", () => {
  // Berlin moves to summer time at 02:00 on 28 March 2027.
  assert.equal(zonedToUtc("2027-03-28", "01:30", "Europe/Berlin").toISOString(), "2027-03-28T00:30:00.000Z");
  assert.equal(zonedToUtc("2027-03-28", "20:00", "Europe/Berlin").toISOString(), "2027-03-28T18:00:00.000Z");
  // New York moves back to standard time on 7 November 2027.
  assert.equal(zonedToUtc("2027-11-07", "20:00", "America/New_York").toISOString(), "2027-11-08T01:00:00.000Z");
});

test("todayIn: the same instant is a different date in different cities", () => {
  const instant = new Date("2027-01-21T03:00:00Z");
  assert.equal(todayIn("America/Mexico_City", instant), "2027-01-20");
  assert.equal(todayIn("Europe/Berlin", instant), "2027-01-21");
});

test("isValidTimeZone", () => {
  assert.equal(isValidTimeZone("Europe/Berlin"), true);
  assert.equal(isValidTimeZone("America/Argentina/Buenos_Aires"), true);
  assert.equal(isValidTimeZone("UTC"), true);
  assert.equal(isValidTimeZone("Mars/Olympus_Mons"), false);
  assert.equal(isValidTimeZone("Europe/Berlin; DROP TABLE"), false);
  assert.equal(isValidTimeZone(""), false);
});

test("dates are written in English", () => {
  assert.equal(longDate("2026-12-30"), "Wednesday 30 December");
  assert.equal(shortDate("2027-01-29"), "29 Jan");
  assert.equal(weekday("2027-01-05"), "Tue");
  assert.equal(monthHeading("2027-01"), "January 2027");
});
