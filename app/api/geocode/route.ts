import { isLatLon } from "@/lib/geo";
import { nominatim } from "@/lib/providers/geocoding";
import { ProviderError } from "@/lib/providers/http";

// POST so that searches and positions stay out of URL access logs.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (query.length < 3 || query.length > 150) {
    return Response.json({ error: "Type at least three characters of a place name or address." }, { status: 400 });
  }
  try {
    const results = await nominatim.search(query, isLatLon(body.near) ? body.near : undefined);
    return Response.json({ results });
  } catch (e) {
    const reason = e instanceof ProviderError ? e.message : "Something went wrong.";
    return Response.json({ error: `Place search is unavailable. ${reason}` }, { status: 503 });
  }
}
