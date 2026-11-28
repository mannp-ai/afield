export type LatLon = [number, number]; // [lat, lon], Leaflet order
export type Mode = "walk" | "cycle";
export const MINUTES = [15, 30, 45, 60] as const;

export const INTERESTS = {
  architecture: "Old buildings & monuments",
  nature: "Parks & water",
  cafes: "Independent cafés",
  books: "Bookshops",
  art: "Public art & galleries",
  streets: "Pedestrian streets",
  culture: "Local culture",
  pause: "Gardens & libraries",
} as const;
export type Interest = keyof typeof INTERESTS;

export interface Place {
  id: string;
  name: string;
  kind: string; // human label, e.g. "café"
  at: LatLon;
  interests: Interest[];
}

export interface Path {
  geometry: LatLon[];
  distance: number; // metres
  duration: number; // seconds, moving time only
}

export type RouteKind = "usual" | "long" | "sidequest";
export interface RouteOption extends Path {
  kind: RouteKind;
  places: Place[]; // verified to lie close to the geometry
  // a sidequest with no listed places: a longer way only, and why
  wander?: "no-data" | "thin-map";
}

export const ROUTE_NAMES: Record<RouteKind, string> = {
  usual: "The usual",
  long: "The long way",
  sidequest: "The sidequest",
};

export interface Plan {
  routes: RouteOption[];
  notes: string[]; // honest explanations of anything missing
  routing?: RoutingCredit; // set by the API, shown on the map
}

export interface RoutingCredit {
  name: string;
  url: string;
}

export interface PlanRequest {
  start: LatLon;
  end: LatLon;
  mode: Mode;
  minutes: number;
  interests: Interest[];
}

export interface GeocodeResult {
  label: string;
  detail: string;
  at: LatLon;
}
