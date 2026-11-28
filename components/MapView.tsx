"use client";

import L from "leaflet";
import { useCallback, useEffect, useRef, useState } from "react";
import { Circle, CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, ZoomControl } from "react-leaflet";
import { MOTION, reducedMotion } from "@/lib/motion";
import { tiles } from "@/lib/providers/map";
import type { LatLon, RouteKind, RouteOption, RoutingCredit } from "@/lib/types";
import { LINE } from "./lines";

export interface Position {
  at: LatLon;
  accuracy: number;
}

const icon = (svg: string, size: number) =>
  L.divIcon({ className: "pin", html: svg, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });

const startIcon = icon(
  '<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="8" fill="#f3eee3" stroke="#292820" stroke-width="4"/></svg>',
  22,
);
const endIcon = icon(
  '<svg viewBox="0 0 30 30"><path d="M6 7l18 17M24 6L7 24" stroke="#f3eee3" stroke-width="8" stroke-linecap="round"/><path d="M6 7l18 17M24 6L7 24" stroke="#292820" stroke-width="4" stroke-linecap="round"/></svg>',
  30,
);

function Fit({ points }: { points: LatLon[] }) {
  const map = useMap();
  const framed = useRef(false);
  useEffect(() => {
    map.invalidateSize();
    // jump to the first frame, glide between later ones
    const animate = framed.current && !reducedMotion();
    framed.current = true;
    map.fitBounds(L.latLngBounds(points), { padding: [28, 28], animate, duration: MOTION.mapPan });
  }, [map, points]);
  // the sheet below the map changes height between stages; tell Leaflet
  useEffect(() => {
    const watcher = new ResizeObserver(() => map.invalidateSize());
    watcher.observe(map.getContainer());
    return () => watcher.disconnect();
  }, [map]);
  return null;
}

/**
 * The chosen route, inked from start to finish once when it is chosen.
 * Only the stroke is animated: the geometry is the router's, untouched, and the map stays usable.
 */
function ActiveRoute({ route }: { route: RouteOption }) {
  const halo = useRef<L.Polyline>(null);
  const line = useRef<L.Polyline>(null);
  const dashed = Boolean(LINE[route.kind].dashArray);

  useEffect(() => {
    if (reducedMotion()) return;
    const running: Animation[] = [];
    const inked: Element[] = [];
    const timing: KeyframeAnimationOptions = {
      duration: MOTION.draw,
      delay: MOTION.drawDelay,
      easing: MOTION.easePen,
      fill: "backwards",
    };
    const draw = (path: Element) => {
      // pathLength keeps the animation right even if the map zooms while it runs
      path.setAttribute("pathLength", "1");
      inked.push(path);
      const animation = path.animate(
        [
          { strokeDasharray: "1 1", strokeDashoffset: "1" },
          { strokeDasharray: "1 1", strokeDashoffset: "0" },
        ],
        timing,
      );
      animation.onfinish = () => path.removeAttribute("pathLength");
      running.push(animation);
    };

    const under = halo.current?.getElement();
    const over = line.current?.getElement();
    if (under) draw(under);
    // a dashed line cannot be drawn without losing its dashes, so it fades in over the drawn halo
    if (over && dashed) running.push(over.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], timing));
    else if (over) draw(over);

    return () => {
      running.forEach((a) => a.cancel());
      inked.forEach((path) => path.removeAttribute("pathLength"));
    };
  }, [dashed]);

  return (
    <>
      <Polyline ref={halo} positions={route.geometry} pathOptions={{ color: "#fffdf7", weight: 10, opacity: 0.9 }} interactive={false} />
      <Polyline ref={line} positions={route.geometry} pathOptions={{ ...LINE[route.kind], weight: 5.5, opacity: 1 }} interactive={false} />
    </>
  );
}

function Recentre({ position, route }: { position: Position | null; route: LatLon[] }) {
  const map = useMap();
  const go = useCallback(() => {
    if (position) map.setView(position.at, Math.max(map.getZoom(), 17));
    else map.fitBounds(L.latLngBounds(route), { padding: [28, 28] });
  }, [map, position, route]);

  // jump to the walker once, when their position first arrives
  const centred = useRef(false);
  useEffect(() => {
    if (position && !centred.current) {
      centred.current = true;
      go();
    }
  }, [position, go]);

  return (
    <button
      type="button"
      onClick={go}
      className="btn absolute top-3 left-3 z-[1000] border border-ink/40 bg-paper text-sm"
    >
      {position ? "Re-centre on me" : "Show whole route"}
    </button>
  );
}

interface Props {
  routes: RouteOption[];
  selected: RouteKind;
  start: LatLon;
  end: LatLon;
  position?: Position | null;
  exploring?: boolean;
  routing?: RoutingCredit;
}

export default function MapView({ routes, selected, start, end, position = null, exploring = false, routing }: Props) {
  const [tileTrouble, setTileTrouble] = useState(false);
  const active = routes.find((r) => r.kind === selected) ?? routes[0];
  const others = exploring ? [] : routes.filter((r) => r !== active);
  const [still] = useState(reducedMotion);

  return (
    <div className="relative h-full w-full">
      <MapContainer
        center={start}
        zoom={15}
        zoomControl={false}
        zoomAnimation={!still}
        fadeAnimation={!still}
        markerZoomAnimation={!still}
        className="h-full w-full"
      >
        <TileLayer
          url={tiles.url}
          attribution={
            routing ? `${tiles.attribution} · Routing: <a href="${routing.url}">${routing.name}</a>` : tiles.attribution
          }
          maxZoom={tiles.maxZoom}
          eventHandlers={{ tileerror: () => setTileTrouble(true), tileload: () => setTileTrouble(false) }}
        />
        <ZoomControl position="topright" />
        <Fit points={active.geometry} />
        {others.map((r) => (
          <Polyline key={`${r.kind}-halo`} positions={r.geometry} pathOptions={{ color: "#fffdf7", weight: 6, opacity: 0.9 }} interactive={false} />
        ))}
        {others.map((r) => (
          <Polyline key={r.kind} positions={r.geometry} pathOptions={{ ...LINE[r.kind], weight: 3.5, opacity: 0.6 }} interactive={false} />
        ))}
        <ActiveRoute key={active.kind} route={active} />
        {active.places.map((p) => (
          <CircleMarker
            key={`${active.kind}-${p.id}`}
            className="stop-in"
            center={p.at}
            radius={8}
            pathOptions={{ color: "#292820", weight: 2, fillColor: "#f3eee3", fillOpacity: 1 }}
          >
            <Popup>
              <strong>{p.name}</strong>
              <br />
              {p.kind}
            </Popup>
          </CircleMarker>
        ))}
        <Marker position={start} icon={startIcon} title="Start" alt="Start" />
        <Marker position={end} icon={endIcon} title="Destination" alt="Destination" />
        {position && (
          <>
            <Circle center={position.at} radius={position.accuracy} pathOptions={{ weight: 0, fillColor: "#1d5fd1", fillOpacity: 0.12 }} />
            <CircleMarker center={position.at} radius={7} pathOptions={{ color: "#fff", weight: 3, fillColor: "#1d5fd1", fillOpacity: 1 }} />
          </>
        )}
        <Recentre position={position} route={active.geometry} />
      </MapContainer>
      {tileTrouble && (
        <p role="status" className="absolute inset-x-3 top-16 z-[1000] bg-paper p-2 text-sm text-rust">
          Some map tiles did not load. Check your connection; the route line is still correct.
        </p>
      )}
    </div>
  );
}
