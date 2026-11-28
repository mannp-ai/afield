// Places along a line, from OpenStreetMap via Overpass.
import { locate, resample } from "../geo.ts";
import type { PlaceFinder } from "../planner.ts";
import type { Interest, LatLon, Place } from "../types.ts";
import { getJson, memo, ProviderError, throttle } from "./http.ts";

type Tags = Record<string, string>;

const HISTORIC = "building|monument|memorial|castle|fort|temple|church|city_gate|tomb";

/** Which returned tags count towards each interest a person can choose. */
const MATCHES: Record<Interest, (t: Tags) => boolean> = {
  architecture: (t) => new RegExp(`^(${HISTORIC})$`).test(t.historic ?? ""),
  nature: (t) => /^(park|garden|nature_reserve)$/.test(t.leisure ?? "") || t.natural === "water",
  // "independent" = no chain brand recorded in OpenStreetMap
  cafes: (t) => t.amenity === "cafe" && !isChain(t),
  books: (t) => t.shop === "books",
  art: (t) => /^(artwork|gallery)$/.test(t.tourism ?? ""),
  streets: (t) => /^(pedestrian|living_street)$/.test(t.highway ?? ""),
  culture: (t) => t.tourism === "museum" || /^(theatre|arts_centre|marketplace|library)$/.test(t.amenity ?? ""),
  pause: (t) => t.leisure === "garden" || t.amenity === "library",
};
const ALL = Object.keys(MATCHES) as Interest[];

const isChain = (t: Tags) => Boolean(t.brand || t["brand:wikidata"]);

/**
 * Ordinary things worth walking past. They match no particular interest, but they are what most
 * neighbourhoods actually have mapped, so a sidequest is still possible where the rest is thin.
 */
function isEveryday(t: Tags): boolean {
  if (/^(place_of_worship|fountain)$/.test(t.amenity ?? "")) return true;
  if (t.amenity === "ice_cream" || /^(bakery|confectionery)$/.test(t.shop ?? "")) return !isChain(t);
  return t.leisure === "playground" || t.natural === "tree" || /^(attraction|viewpoint)$/.test(t.tourism ?? "") || Boolean(t.historic);
}

/** One query shape for everyone: preferences are applied afterwards, so nothing needs asking twice. */
const SELECTORS = [
  '["historic"]',
  '["leisure"~"^(park|garden|nature_reserve|playground)$"]',
  '["natural"~"^(water|tree)$"]',
  '["shop"~"^(books|bakery|confectionery)$"]',
  '["amenity"~"^(cafe|theatre|arts_centre|marketplace|library|place_of_worship|fountain|ice_cream)$"]',
  '["tourism"~"^(artwork|gallery|museum|attraction|viewpoint)$"]',
  '["highway"~"^(pedestrian|living_street)$"]',
];

const WORDS: Record<string, string> = { confectionery: "sweet shop", books: "bookshop", cafe: "café", ice_cream: "ice cream" };

function kindOf(t: Tags): string {
  if (t.highway) return "pedestrian street";
  if (t.natural) return t.natural;
  const raw = t.historic || t.tourism || t.amenity || t.shop || t.leisure || "place";
  if (raw === "yes") return "historic place";
  return WORDS[raw] ?? raw.replace(/_/g, " ");
}

type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Tags };

export function parsePlaces(elements: Element[]): Place[] {
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const e of elements) {
    const t = e.tags ?? {};
    const name = t["name:en"] || t.name;
    const point = e.center ?? (e.lat !== undefined ? { lat: e.lat, lon: e.lon! } : undefined);
    if (!name || !point || seen.has(name)) continue;
    if (t.access === "private" || t.access === "no") continue;
    const interests = ALL.filter((i) => MATCHES[i](t));
    if (!interests.length && !isEveryday(t)) continue;
    seen.add(name);
    places.push({ id: `${e.type}/${e.id}`, name, kind: kindOf(t), at: [point.lat, point.lon], interests });
  }
  return places;
}

/**
 * A few boxes covering the corridor. Boxes are several times faster for the shared servers
 * than an "around a line" filter; the exact distance check happens here afterwards.
 */
function boxes(line: LatLon[], radius: number): string[] {
  const points = [...resample(line, 100), line[line.length - 1]];
  const count = Math.min(6, Math.max(1, Math.ceil(points.length / 20))); // about 2 km each
  const size = Math.ceil(points.length / count);
  return Array.from({ length: count }, (_, i) => points.slice(i * size, (i + 1) * size + 1))
    .filter((part) => part.length)
    .map((part) => {
      const lats = part.map((p) => p[0]);
      const lons = part.map((p) => p[1]);
      const dLat = radius / 111_320;
      const dLon = dLat / Math.cos((lats[0] * Math.PI) / 180);
      return [Math.min(...lats) - dLat, Math.min(...lons) - dLon, Math.max(...lats) + dLat, Math.max(...lons) + dLon]
        .map((n) => n.toFixed(5))
        .join(",");
    });
}

export function buildQuery(line: LatLon[], radius: number): string {
  const statements = boxes(line, radius).flatMap((box) => SELECTORS.map((s) => `nwr${s}["name"](${box});`));
  return `[out:json][timeout:8];(${statements.join("")});out center 800;`;
}

const DEFAULTS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const wait = throttle(1100, 10);
const cache = memo<Place[]>(60 * 60_000, 100);
let preferred = 0; // last endpoint that worked, so a dead one is not retried on every request

export const overpass: PlaceFinder = (line, radius) => {
  const query = buildQuery(line, radius);
  return cache(`${radius}:${line.join(";")}:${query}`, async () => {
    const urls = process.env.OVERPASS_URLS?.split(",").map((s) => s.trim()).filter(Boolean) ?? DEFAULTS;
    for (let n = 0; n < urls.length; n++) {
      const i = (preferred + n) % urls.length;
      try {
        await wait();
        const reply = (await getJson(urls[i], { method: "POST", body: new URLSearchParams({ data: query }) }, 12_000)) as {
          elements?: Element[];
          remark?: string;
        };
        // a server-side timeout arrives as a 200 with a remark and partial data
        if (!reply.elements || reply.remark?.includes("error")) throw new ProviderError(reply.remark || "no data");
        preferred = i;
        return parsePlaces(reply.elements).filter((p) => locate(p.at, line).offset <= radius);
      } catch (e) {
        // host and reason only: never log the query, it contains the user's whereabouts
        console.warn(`places: ${new URL(urls[i]).host} failed: ${e instanceof Error ? e.message : "unknown"}`);
      }
    }
    throw new ProviderError("Place data is unavailable.");
  });
};
