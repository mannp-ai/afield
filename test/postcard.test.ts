import assert from "node:assert/strict";
import { test } from "node:test";
import { distance } from "../lib/geo.ts";
import { HIDE_RADIUS, hideEnds, toShape } from "../lib/postcard.ts";
import { LOOKOUTS } from "../lib/questions.ts";
import type { LatLon } from "../lib/types.ts";

const A: LatLon = [12.97, 77.59];
const B: LatLon = [12.97, 77.6]; // about 1.08 km east

test("nothing near either end survives", () => {
  const kept = hideEnds([A, B]);
  assert.ok(kept.length > 8);
  for (const p of kept) assert.ok(distance(p, A) > HIDE_RADIUS && distance(p, B) > HIDE_RADIUS);
});

test("a route that loops back past its start stays hidden there too", () => {
  const north: LatLon = [12.975, 77.59];
  const home: LatLon = [12.9701, 77.59]; // passes the front door again
  const kept = hideEnds([A, north, home, B]);
  for (const p of kept) assert.ok(distance(p, A) > HIDE_RADIUS);
});

test("a very short walk draws no line at all", () => {
  assert.deepEqual(hideEnds([A, [12.97, 77.592]]), []);
});

test("the shape fits its box at any angle", () => {
  for (const angle of [0, 1, 2.5, 5]) {
    for (const [x, y] of toShape(hideEnds([A, [12.975, 77.595], B]), 600, 200, angle)) {
      assert.ok(x >= -0.01 && x <= 600.01 && y >= -0.01 && y <= 200.01);
    }
  }
});

test("every thing to look for has a line for the card", () => {
  for (const l of LOOKOUTS) assert.match(l.card, /^I went .+\.$/);
});
