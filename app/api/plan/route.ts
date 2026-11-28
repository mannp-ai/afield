import { isLatLon } from "@/lib/geo";
import { buildPlan, PlanError } from "@/lib/planner";
import { ProviderError } from "@/lib/providers/http";
import { overpass } from "@/lib/providers/places";
import { routingProvider } from "@/lib/providers/routing";
import { INTERESTS, MINUTES, type Interest, type PlanRequest } from "@/lib/types";

export const maxDuration = 60;

function parse(body: Record<string, unknown> | null): PlanRequest | null {
  if (!body || !isLatLon(body.start) || !isLatLon(body.end)) return null;
  if (body.mode !== "walk" && body.mode !== "cycle") return null;
  if (!(MINUTES as readonly unknown[]).includes(body.minutes)) return null;
  const interests = Array.isArray(body.interests)
    ? [...new Set(body.interests.filter((i): i is Interest => typeof i === "string" && Object.hasOwn(INTERESTS, i)))]
    : [];
  return { start: body.start, end: body.end, mode: body.mode, minutes: body.minutes as number, interests };
}

export async function POST(request: Request) {
  const input = parse(await request.json().catch(() => null));
  if (!input) return Response.json({ error: "That request was incomplete." }, { status: 400 });
  try {
    const routing = routingProvider();
    const plan = await buildPlan(input, routing.router(input.mode), overpass);
    return Response.json({ ...plan, routing: routing.credit });
  } catch (e) {
    if (e instanceof PlanError) return Response.json({ error: e.message }, { status: 422 });
    const reason = e instanceof ProviderError ? e.message : "Something went wrong.";
    return Response.json({ error: `Routes are unavailable right now. ${reason}` }, { status: 503 });
  }
}
