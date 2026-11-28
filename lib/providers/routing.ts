// RoutingProvider adapters. Swap with ROUTING_PROVIDER; nothing else needs to change.
import type { Router } from "../planner.ts";
import type { LatLon, Mode, Path, RoutingCredit } from "../types.ts";
import { getJson, memo, ProviderError, throttle } from "./http.ts";

export interface RoutingProvider {
  credit: RoutingCredit;
  router(mode: Mode): Router;
}

const wait = throttle(1100);
const cache = memo<Path[]>(10 * 60_000);
const flip = (c: [number, number]): LatLon => [c[1], c[0]];

type OsrmReply = {
  code?: string;
  routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
  waypoints?: { distance: number }[];
};

const osrm: RoutingProvider = {
  credit: { name: "FOSSGIS OSRM", url: "https://routing.openstreetmap.de/about.html" },
  router: (mode) => (points, alternatives) =>
    cache(`osrm:${mode}:${alternatives}:${points.join(";")}`, async () => {
      const base =
        mode === "walk"
          ? process.env.OSRM_FOOT_URL || "https://routing.openstreetmap.de/routed-foot"
          : process.env.OSRM_BIKE_URL || "https://routing.openstreetmap.de/routed-bike";
      const coords = points.map(([lat, lon]) => `${lon.toFixed(6)},${lat.toFixed(6)}`).join(";");
      await wait();
      // the profile segment is ignored: the server prefix (routed-foot/bike) picks the graph
      const reply = (await getJson(
        `${base}/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=false&alternatives=${alternatives ? 3 : "false"}`,
      )) as OsrmReply;
      if (reply.code === "NoRoute" || reply.code === "NoSegment") return [];
      if (reply.code !== "Ok" || !reply.routes) throw new ProviderError("The routing service returned an error.");
      // A point snapped far from where it was asked for means there is no way there.
      if (reply.waypoints?.some((w) => w.distance > 300)) return [];
      return reply.routes.map((r) => ({
        distance: r.distance,
        duration: r.duration,
        geometry: r.geometry.coordinates.map(flip),
      }));
    }),
};

type OrsReply = {
  features?: {
    geometry: { coordinates: [number, number][] };
    properties: { summary: { distance?: number; duration?: number } };
  }[];
  error?: { code?: number };
};

const openRouteService: RoutingProvider = {
  credit: { name: "openrouteservice by HeiGIT", url: "https://openrouteservice.org/" },
  router: (mode) => (points, alternatives) =>
    cache(`ors:${mode}:${alternatives}:${points.join(";")}`, async () => {
      const key = process.env.ORS_API_KEY;
      if (!key) throw new ProviderError("Routing is not set up: ORS_API_KEY is missing on the server.");
      const base = process.env.ORS_BASE_URL || "https://api.heigit.org/openrouteservice";
      const profile = mode === "walk" ? "foot-walking" : "cycling-regular";
      await wait();
      const reply = (await getJson(`${base}/v2/directions/${profile}/geojson`, {
        method: "POST",
        headers: { Authorization: key, "Content-Type": "application/json" },
        body: JSON.stringify({
          coordinates: points.map(([lat, lon]) => [lon, lat]),
          instructions: false,
          ...(alternatives && points.length === 2 ? { alternative_routes: { target_count: 3 } } : {}),
        }),
      })) as OrsReply;
      // 2009: route not found, 2010: point not near a way
      if (reply.error?.code === 2009 || reply.error?.code === 2010) return [];
      if (!reply.features) throw new ProviderError("The routing service returned an error.");
      return reply.features.map((f) => ({
        distance: f.properties.summary.distance ?? 0,
        duration: f.properties.summary.duration ?? 0,
        geometry: f.geometry.coordinates.map(flip),
      }));
    }),
};

export function routingProvider(): RoutingProvider {
  return process.env.ROUTING_PROVIDER === "openrouteservice" ? openRouteService : osrm;
}
