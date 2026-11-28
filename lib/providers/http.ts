// Server-only helpers shared by the provider adapters.

export class ProviderError extends Error {}

export const userAgent = () => process.env.APP_USER_AGENT || "Afield/0.1 (non-commercial exploration app)";

/**
 * Space out calls to a community server (policies ask for at most 1/s).
 * Per server instance only: Vercel may run several. See README.
 */
export function throttle(intervalMs: number, maxQueued = 20) {
  let next = 0;
  let queued = 0;
  return async function wait() {
    if (queued >= maxQueued) throw new ProviderError("The free map service is busy. Try again in a minute.");
    queued++;
    const now = Date.now();
    const at = Math.max(now, next);
    next = at + intervalMs;
    if (at > now) await new Promise((r) => setTimeout(r, at - now));
    queued--;
  };
}

/** Small in-memory cache. Nothing is written to disk or a database. */
export function memo<T>(ttlMs: number, max = 200) {
  const store = new Map<string, { until: number; value: T }>();
  return async function cached(key: string, load: () => Promise<T>): Promise<T> {
    const hit = store.get(key);
    if (hit && hit.until > Date.now()) return hit.value;
    const value = await load();
    store.set(key, { until: Date.now() + ttlMs, value });
    if (store.size > max) store.delete(store.keys().next().value!);
    return value;
  };
}

export async function getJson(url: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": userAgent(), Accept: "application/json", ...init.headers },
    });
  } catch {
    throw new ProviderError("A map service did not respond.");
  }
  if (res.status === 429) throw new ProviderError("The free map service is limiting requests. Wait a minute and retry.");
  if (res.status === 401 || res.status === 403) throw new ProviderError("A map service refused the request. Check its key or quota.");
  // OSRM and ORS report "no route" with a 4xx and a JSON body; let the adapters read it.
  const body = await res.json().catch(() => null);
  if (body === null || res.status >= 500) throw new ProviderError("A map service is having trouble.");
  return body;
}
