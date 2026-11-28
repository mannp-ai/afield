import type { LatLon } from "./types.ts";

const M_PER_DEG = 111_320;

/** Local flat projection in metres. Accurate enough at city scale. */
function project(p: LatLon, lat0: number): [number, number] {
  return [p[1] * M_PER_DEG * Math.cos((lat0 * Math.PI) / 180), p[0] * M_PER_DEG];
}

export function distance(a: LatLon, b: LatLon): number {
  const lat0 = (a[0] + b[0]) / 2;
  const [ax, ay] = project(a, lat0);
  const [bx, by] = project(b, lat0);
  return Math.hypot(bx - ax, by - ay);
}

/** Nearest distance from p to a polyline, and how far along (0..1) that nearest point is. */
export function locate(p: LatLon, line: LatLon[]): { offset: number; along: number } {
  const lat0 = p[0];
  const [px, py] = project(p, lat0);
  const pts = line.map((q) => project(q, lat0));
  let best = Infinity;
  let bestAlong = 0;
  let travelled = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const dx = pts[i + 1][0] - ax;
    const dy = pts[i + 1][1] - ay;
    const len = Math.hypot(dx, dy);
    const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (len * len))) : 0;
    const d = Math.hypot(px - ax - t * dx, py - ay - t * dy);
    if (d < best) {
      best = d;
      bestAlong = travelled + t * len;
    }
    travelled += len;
  }
  return { offset: best, along: travelled ? bestAlong / travelled : 0 };
}

/** Points every `step` metres along a line. */
export function resample(line: LatLon[], step: number): LatLon[] {
  const out: LatLon[] = line.length ? [line[0]] : [];
  let carry = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const len = distance(a, b);
    for (let d = step - carry; d <= len; d += step) {
      out.push([a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len]);
    }
    carry = (carry + len) % step;
  }
  return out;
}

/** Share of a route that doubles back over itself (out-and-back spurs). 0..1 */
export function retraced(line: LatLon[]): number {
  const pts = resample(line, 20);
  if (pts.length < 2) return 0;
  let repeats = 0;
  for (let i = 0; i < pts.length; i++) {
    // ignore the last few samples: they are naturally close to this one
    for (let j = 0; j < i - 7; j++) {
      if (distance(pts[i], pts[j]) < 14) {
        repeats++;
        break;
      }
    }
  }
  // each doubled-back metre is counted once (on the return), so double it
  return Math.min(1, (2 * repeats) / pts.length);
}

/** A point off to one side of the middle of a→b. side: 1 = left, -1 = right. */
export function sidePoint(a: LatLon, b: LatLon, offset: number, side: 1 | -1): LatLon {
  const lat0 = (a[0] + b[0]) / 2;
  const [ax, ay] = project(a, lat0);
  const [bx, by] = project(b, lat0);
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const x = (ax + bx) / 2 - ((by - ay) / len) * offset * side;
  const y = (ay + by) / 2 + ((bx - ax) / len) * offset * side;
  return [y / M_PER_DEG, x / (M_PER_DEG * Math.cos((lat0 * Math.PI) / 180))];
}

export function isLatLon(v: unknown): v is LatLon {
  return (
    Array.isArray(v) &&
    v.length === 2 &&
    v.every((n) => typeof n === "number" && Number.isFinite(n)) &&
    Math.abs(v[0]) <= 90 &&
    Math.abs(v[1]) <= 180
  );
}
