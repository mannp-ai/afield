// GeocodingProvider: Nominatim-compatible search. Only called on an explicit submit (no autocomplete).
import type { GeocodeResult, LatLon } from "../types.ts";
import { getJson, memo, ProviderError, throttle } from "./http.ts";

export interface GeocodingProvider {
  search(query: string, near?: LatLon): Promise<GeocodeResult[]>;
}

const wait = throttle(1100, 10);
const cache = memo<GeocodeResult[]>(24 * 60 * 60_000, 500);

type Hit = { lat: string; lon: string; name?: string; display_name: string };

export const nominatim: GeocodingProvider = {
  search(query, near) {
    const params = new URLSearchParams({ q: query, format: "jsonv2", limit: "5" });
    if (near) {
      // bias (not restrict) results to roughly 25 km around the start; coarse on purpose
      const [lat, lon] = near.map((n) => Math.round(n * 10) / 10);
      params.set("viewbox", `${lon - 0.25},${lat + 0.25},${lon + 0.25},${lat - 0.25}`);
    }
    return cache(params.toString().toLowerCase(), async () => {
      await wait();
      const base = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";
      const hits = await getJson(`${base}/search?${params}`, { headers: { "Accept-Language": "en" } });
      if (!Array.isArray(hits)) throw new ProviderError("Place search is having trouble.");
      return (hits as Hit[]).map((h) => {
        const parts = h.display_name.split(", ");
        const label = h.name || parts[0];
        return {
          label,
          detail: parts.filter((p) => p !== label).slice(0, 4).join(", "),
          at: [Number(h.lat), Number(h.lon)] as LatLon,
        };
      });
    });
  },
};
