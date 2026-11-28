// Turning a walked route into a drawing that does not give away where it began or ended.
import { distance, resample } from "./geo.ts";
import type { LatLon } from "./types.ts";

export const HIDE_RADIUS = 150; // metres around both ends that never reach the card

/**
 * The longest stretch of the route that stays more than HIDE_RADIUS from both ends,
 * including any point where the route loops back past them. Empty if too little is left.
 */
export function hideEnds(route: LatLon[]): LatLon[] {
  if (route.length < 2) return [];
  const start = route[0];
  const end = route[route.length - 1];
  let best: LatLon[] = [];
  let run: LatLon[] = [];
  for (const p of resample(route, 20)) {
    if (distance(p, start) > HIDE_RADIUS && distance(p, end) > HIDE_RADIUS) run.push(p);
    else run = [];
    if (run.length > best.length) best = run;
  }
  return best.length >= 8 ? best : [];
}

/**
 * Fit a line into a width x height box, turned by `angle` radians so it cannot be laid over a map
 * at a glance, and smoothed so it reads as a pen line rather than as streets.
 */
export function toShape(line: LatLon[], width: number, height: number, angle: number): [number, number][] {
  if (!line.length) return [];
  const squash = Math.cos((line[0][0] * Math.PI) / 180);
  const turned = line.map(([lat, lon]): [number, number] => {
    const x = lon * squash;
    const y = -lat;
    return [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
  });
  const smooth = turned.map((_, i): [number, number] => {
    const near = turned.slice(Math.max(0, i - 2), i + 3);
    return [near.reduce((s, p) => s + p[0], 0) / near.length, near.reduce((s, p) => s + p[1], 0) / near.length];
  });
  const xs = smooth.map((p) => p[0]);
  const ys = smooth.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  const scale = Math.min(width / (spanX || 1e-9), height / (spanY || 1e-9));
  const padX = (width - spanX * scale) / 2;
  const padY = (height - spanY * scale) / 2;
  return smooth.map(([x, y]) => [padX + (x - minX) * scale, padY + (y - minY) * scale]);
}
