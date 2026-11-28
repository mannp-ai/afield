import assert from "node:assert/strict";
import { test } from "node:test";
import { distance, locate, retraced, sidePoint } from "../lib/geo.ts";
import { buildPlan, PlanError, type PlaceFinder, type Router } from "../lib/planner.ts";
import { buildQuery, parsePlaces } from "../lib/providers/places.ts";
import { routingProvider } from "../lib/providers/routing.ts";
import { pickLookout, pickQuestions } from "../lib/questions.ts";
import type { LatLon, Place, PlanRequest } from "../lib/types.ts";

// Test doubles only. Straight segments stand in for streets; nothing here ships.
const A: LatLon = [12.97, 77.59];
const B: LatLon = [12.97, 77.6]; // about 1.08 km east
const fakeRouter: Router = async (points) => {
  const d = points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
  return [{ geometry: points, distance: d, duration: d / 1.25 }];
};
const cafe: Place = { id: "node/1", name: "Test café", kind: "café", at: [12.9712, 77.595], interests: ["cafes"] };
const finds = (places: Place[]): PlaceFinder => async () => places;
const req: PlanRequest = { start: A, end: B, mode: "walk", minutes: 30, interests: ["cafes"] };

test("builds three routes within the time available", async () => {
  const plan = await buildPlan(req, fakeRouter, finds([cafe]));
  assert.deepEqual(plan.routes.map((r) => r.kind), ["usual", "long", "sidequest"]);
  const [usual, long, quest] = plan.routes;
  assert.ok(long.duration > usual.duration * 1.12);
  assert.ok(plan.routes.every((r) => r.duration <= 30 * 60));
  assert.equal(quest.places[0].name, "Test café");
  for (const p of quest.places) assert.ok(locate(p.at, quest.geometry).offset <= 60);
});

test("walking and cycling both plan", async () => {
  const plan = await buildPlan({ ...req, mode: "cycle" }, fakeRouter, finds([]));
  assert.equal(plan.routes[0].kind, "usual");
});

test("no spare time means only the direct route, with a reason", async () => {
  const plan = await buildPlan({ ...req, minutes: 15 }, fakeRouter, finds([cafe]));
  assert.equal(plan.routes.length, 1);
  assert.match(plan.notes[0], /no room to wander.*Choose 30 minutes or more/);
});

test("no places data still gives a sidequest, labelled as a wander", async () => {
  const plan = await buildPlan(req, fakeRouter, async () => {
    throw new Error("down");
  });
  const quest = plan.routes.find((r) => r.kind === "sidequest")!;
  assert.equal(quest.wander, "no-data");
  assert.deepEqual(quest.places, []);
  assert.ok(plan.notes.some((n) => /did not arrive/.test(n)));
});

test("an unmapped neighbourhood still gets a sidequest", async () => {
  const plan = await buildPlan(req, fakeRouter, finds([]));
  assert.equal(plan.routes.find((r) => r.kind === "sidequest")?.wander, "thin-map");
});

test("where every detour doubles back a little, one is still offered", async () => {
  // every route through a side point returns the same way for a third of its length
  const spurs: Router = async (points, alt) => {
    if (points.length === 2) return fakeRouter(points, alt);
    const [a, mid, b] = points;
    const there: LatLon = [(a[0] + mid[0]) / 2, (a[1] + mid[1]) / 2];
    const line = [a, there, mid, there, b];
    const d = line.slice(1).reduce((sum, p, i) => sum + distance(line[i], p), 0);
    return [{ geometry: line, distance: d, duration: d / 1.25 }];
  };
  const plan = await buildPlan({ ...req, minutes: 60 }, spurs, finds([]));
  assert.ok(plan.routes.some((r) => r.kind === "sidequest"));
});

test("says so when nothing picked is nearby", async () => {
  const temple: Place = { id: "node/9", name: "Test temple", kind: "place of worship", at: cafe.at, interests: [] };
  const plan = await buildPlan({ ...req, interests: ["books"] }, fakeRouter, finds([temple]));
  assert.equal(plan.routes.find((r) => r.kind === "sidequest")?.places[0].name, "Test temple");
  assert.ok(plan.notes.some((n) => /Nothing you picked/.test(n)));
});

test("everyday places count, chain bakeries do not", () => {
  const places = parsePlaces([
    { type: "node", id: 1, lat: 1, lon: 1, tags: { amenity: "place_of_worship", name: "Temple" } },
    { type: "node", id: 2, lat: 1, lon: 1, tags: { shop: "confectionery", name: "Sweets" } },
    { type: "node", id: 3, lat: 1, lon: 1, tags: { shop: "bakery", name: "Chain", brand: "X" } },
  ]);
  assert.deepEqual(places.map((p) => p.kind), ["place of worship", "sweet shop"]);
});

test("a router that fails on the first call fails the plan", async () => {
  await assert.rejects(
    buildPlan(req, async () => Promise.reject(new Error("routing down")), finds([])),
    /routing down/,
  );
});

test("a router that fails later keeps the direct route", async () => {
  let calls = 0;
  const flaky: Router = (p, alt) => (calls++ ? Promise.reject(new Error("429")) : fakeRouter(p, alt));
  const plan = await buildPlan(req, flaky, finds([cafe]));
  assert.equal(plan.routes.length, 1);
  assert.ok(plan.notes.some((n) => /stopped answering/.test(n)));
});

test("rejects no route, identical points and over-long trips", async () => {
  await assert.rejects(buildPlan(req, async () => [], finds([])), PlanError);
  await assert.rejects(buildPlan({ ...req, end: A }, fakeRouter, finds([])), PlanError);
  await assert.rejects(buildPlan({ ...req, end: [13.2, 77.59] }, fakeRouter, finds([])), PlanError);
});

test("out-and-back lines are detected as retraced", () => {
  assert.ok(retraced([A, B]) < 0.05);
  assert.ok(retraced([A, B, A]) > 0.8);
});

test("side points sit on opposite sides", () => {
  assert.ok(sidePoint(A, B, 300, 1)[0] > A[0]);
  assert.ok(sidePoint(A, B, 300, -1)[0] < A[0]);
});

test("places: unnamed, private and chain cafés are handled", () => {
  const places = parsePlaces([
    { type: "node", id: 1, lat: 1, lon: 1, tags: { amenity: "cafe", name: "Own" } },
    { type: "node", id: 2, lat: 1, lon: 1, tags: { amenity: "cafe", name: "Chain", brand: "X" } },
    { type: "node", id: 3, lat: 1, lon: 1, tags: { amenity: "cafe" } },
    { type: "way", id: 4, center: { lat: 1, lon: 1 }, tags: { leisure: "garden", name: "Closed", access: "private" } },
  ]);
  assert.deepEqual(places.map((p) => p.name), ["Own"]);
  assert.match(buildQuery([A, B], 200), /place_of_worship[^\]]*\]\["name"\]\(12\.96820,77\.5881\d,12\.97180,/);
});

test("openrouteservice without a key reports a missing key and makes no request", async () => {
  process.env.ROUTING_PROVIDER = "openrouteservice";
  delete process.env.ORS_API_KEY;
  await assert.rejects(routingProvider().router("walk")([A, B], true), /ORS_API_KEY is missing/);
  delete process.env.ROUTING_PROVIDER;
});

test("reflection questions are distinct", () => {
  assert.equal(new Set(pickQuestions(3)).size, 3);
});

test("a different thing to look for is really different", () => {
  const first = pickLookout();
  for (let i = 0; i < 100; i++) assert.notEqual(pickLookout(first).find, first.find);
});
