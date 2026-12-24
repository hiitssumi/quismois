import assert from "node:assert/strict";
import test from "node:test";
import { christmasMidnight } from "./midnight.ts";
import { choose, TREE } from "./options.ts";

const iso = (now: string, tz: string) => new Date(christmasMidnight(Date.parse(now), tz)).toISOString();

test("midnight is local to the owner", () => {
  assert.equal(iso("2026-12-24T06:00:00Z", "Asia/Kolkata"), "2026-12-24T18:30:00.000Z");
  assert.equal(iso("2026-12-24T06:00:00Z", "America/New_York"), "2026-12-25T05:00:00.000Z");
  assert.equal(iso("2026-12-24T06:00:00Z", "Pacific/Kiritimati"), "2026-12-24T10:00:00.000Z");
  assert.equal(iso("2026-07-01T06:00:00Z", "Europe/London"), "2026-12-25T00:00:00.000Z");
});

test("after Christmas the tree is already open; in January it waits for the next one", () => {
  assert.equal(iso("2026-12-28T12:00:00Z", "UTC"), "2026-12-25T00:00:00.000Z");
  assert.equal(iso("2027-01-02T12:00:00Z", "UTC"), "2027-12-25T00:00:00.000Z");
});

test("unknown zones and unknown choices are refused", () => {
  assert.throws(() => christmasMidnight(Date.now(), "Mars/Base"), RangeError);
  assert.equal(choose(TREE, { shape: "tiered" }), null);
  const ok = { shape: "puffy", color: "pine", lights: "ice", ornament: "bows", topper: "moon" };
  assert.deepEqual(choose(TREE, { ...ok, extra: 1 }), ok);
});
