import { distance, locate, retraced, sidePoint } from "./geo.ts";
import { ROUTE_NAMES, type Interest, type LatLon, type Path, type Place, type Plan, type PlanRequest, type RouteKind, type RouteOption } from "./types.ts";

/** Routes through the given points on real ways. The first result is the router's preferred one. */
export type Router = (points: LatLon[], alternatives: boolean) => Promise<Path[]>;
/** Named places within `radius` metres of a line. */
export type PlaceFinder = (line: LatLon[], radius: number, interests: Interest[]) => Promise<Place[]>;

const NEAR = 60; // metres: how close a place must be to count as "along the route"
const MAX_SPUR = 0.2; // extra share of a longer route allowed to double back
const SPEED = { walk: 1.25, cycle: 3.2 }; // m/s, only for sizing the search area

export class PlanError extends Error {}

/** Places that really are beside this path, in walking order. `first` get priority. */
function along(path: Path, places: Place[], first: Place[] = []): Place[] {
  const near = (p: Place) => locate(p.at, path.geometry).offset <= NEAR;
  const chosen = first.filter(near);
  const others = places.filter((p) => near(p) && !chosen.some((c) => c.id === p.id));
  return [...chosen, ...others]
    .slice(0, 6)
    .sort((a, b) => locate(a.at, path.geometry).along - locate(b.at, path.geometry).along);
}

const option = (kind: RouteKind, path: Path, places: Place[]): RouteOption => ({ ...path, kind, places });

function covers(a: Path, b: Path): boolean {
  const step = Math.max(1, Math.floor(a.geometry.length / 40));
  const sample = a.geometry.filter((_, i) => i % step === 0);
  return sample.filter((p) => locate(p, b.geometry).offset < 30).length / sample.length > 0.9;
}
/** True if two routes are practically the same line. */
const sameLine = (a: Path, b: Path) => covers(a, b) && covers(b, a);

async function findLongWay(req: PlanRequest, router: Router, direct: Path, others: Path[]): Promise<Path | null> {
  const budget = req.minutes * 60;
  const target = direct.duration + (budget - direct.duration) * 0.7;
  const minimum = Math.max(direct.duration * 1.12, direct.duration + 120);
  if (minimum > budget) return null;

  const spur = retraced(direct.geometry);
  const fits = (p: Path) =>
    p.duration >= minimum && p.duration <= budget && retraced(p.geometry) <= spur + MAX_SPUR && !sameLine(p, direct);

  const found: Path[] = others.filter(fits);
  const straight = distance(req.start, req.end);
  const wanted = straight * (target / direct.duration); // straight-line length of the two legs
  let offset = Math.sqrt(Math.max((wanted / 2) ** 2 - (straight / 2) ** 2, 150 ** 2));

  // Nudge the router through a point off to one side; it snaps to real ways. Keep only sane results.
  const closeEnough = () => found.some((p) => Math.abs(p.duration - target) < (budget - direct.duration) * 0.25);
  let side: 1 | -1 = 1;
  for (let attempt = 0; attempt < 4 && !closeEnough(); attempt++) {
    // a failure of the service itself propagates; "no way there" is an empty result
    const [path] = await router([req.start, sidePoint(req.start, req.end, offset, side), req.end], false);
    if (path && fits(path)) found.push(path);
    if (path && path.duration > budget) offset *= 0.65;
    else if (path && path.duration < minimum) offset *= 1.5;
    side = side === 1 ? -1 : 1;
  }

  const score = (p: Path) => Math.abs(p.duration - target) + retraced(p.geometry) * budget;
  return found.sort((a, b) => score(a) - score(b))[0] ?? null;
}

/** Up to three places, one from each third of the journey, a little off the direct line. */
export function pickStops(places: Place[], line: LatLon[], interests: Interest[]): Place[] {
  const wanted = new Set(interests);
  const ranked = places
    .map((p) => ({ p, ...locate(p.at, line), match: p.interests.filter((i) => wanted.has(i)).length }))
    .filter((x) => x.along > 0.05 && x.along < 0.95)
    // right on the direct line adds nothing; about 150 m off is the sweet spot
    .sort((a, b) => b.match - a.match || Math.abs(a.offset - 150) - Math.abs(b.offset - 150));
  const stops: typeof ranked = [];
  const usedKinds = new Set<string>();
  for (const third of [0, 1, 2]) {
    const inThird = ranked.filter((x) => Math.min(2, Math.floor(x.along * 3)) === third);
    const pick = inThird.find((x) => !usedKinds.has(x.p.kind)) ?? inThird[0];
    if (pick) {
      stops.push(pick);
      usedKinds.add(pick.p.kind);
    }
  }
  return stops.map((x) => x.p);
}

async function findSidequest(req: PlanRequest, router: Router, direct: Path, places: Place[]): Promise<RouteOption | null> {
  const budget = req.minutes * 60;
  let stops = pickStops(places, direct.geometry, req.interests);
  while (stops.length) {
    const [path] = await router([req.start, ...stops.map((s) => s.at), req.end], false);
    if (path && path.duration <= budget && retraced(path.geometry) <= 0.35) {
      const passed = along(path, places, stops);
      if (passed.some((p) => stops.some((s) => s.id === p.id))) return option("sidequest", path, passed);
    }
    // drop the stop furthest from the direct line and try again
    const furthest = stops
      .map((s, i) => ({ i, d: locate(s.at, direct.geometry).offset }))
      .sort((a, b) => b.d - a.d)[0].i;
    stops = stops.filter((_, i) => i !== furthest);
  }
  return null;
}

export async function buildPlan(req: PlanRequest, router: Router, findPlaces: PlaceFinder): Promise<Plan> {
  const straight = distance(req.start, req.end);
  if (straight < 100) throw new PlanError("Those two points are almost the same place. Pick somewhere a little further.");
  const limit = req.mode === "walk" ? 8_000 : 20_000;
  if (straight > limit) {
    throw new PlanError(
      `That is ${(straight / 1000).toFixed(1)} km in a straight line, too far for a ${req.mode === "walk" ? "walking" : "cycling"} sidequest. Pick somewhere within ${limit / 1000} km.`,
    );
  }

  const [direct, ...others] = await router([req.start, req.end], true);
  if (!direct) throw new PlanError("No route was found between those places. Try a nearby street or landmark.");

  const notes: string[] = [];
  const spare = req.minutes * 60 - direct.duration;

  // How far off the direct line we can afford to look.
  const radius = Math.round(Math.min(700, Math.max(120, (spare * SPEED[req.mode]) / 4)));
  // A different server from routing, so ask while the longer route is being worked out. null = unavailable.
  const finding: Promise<Place[] | null> = findPlaces(direct.geometry, radius, req.interests).catch(() => null);

  const wander = spare >= 120;
  let long: Path | null = null;
  let routingFailed = false;
  // The direct route is already in hand, so a failure from here on still leaves something honest to show.
  if (wander) {
    try {
      long = await findLongWay(req, router, direct, others);
    } catch {
      routingFailed = true;
    }
  }
  const found = await finding;
  const places = found ?? [];

  const routes: RouteOption[] = [option("usual", direct, along(direct, places))];
  if (long) routes.push(option("long", long, along(long, places)));

  if (!wander) {
    notes.push(
      `The direct way takes about ${Math.round(direct.duration / 60)} minutes, so ${req.minutes} minutes leaves no room to wander. Choose more time, or somewhere closer.`,
    );
    return { routes, notes };
  }
  if (!long && !routingFailed) notes.push("No sensible longer route fitted your time without doubling back on itself.");

  if (!found) {
    notes.push("Place data is unavailable right now, so there is no sidequest route. Try again in a minute.");
  } else if (!routingFailed) {
    try {
      const quest = await findSidequest(req, router, direct, places);
      const twin = quest && routes.find((r) => sameLine(quest, r));
      if (twin) notes.push(`The best sidequest follows the same streets as “${ROUTE_NAMES[twin.kind]}”.`);
      else if (quest) routes.push(quest);
      else notes.push("OpenStreetMap lists nothing matching close enough to build a sidequest within your time.");
    } catch {
      routingFailed = true;
    }
  }
  if (routingFailed) {
    notes.push("The routing service stopped answering, so some longer options are missing. Try again in a minute.");
  }
  return { routes, notes };
}
