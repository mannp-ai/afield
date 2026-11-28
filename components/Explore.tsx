"use client";

import { useEffect, useRef, useState } from "react";
import { km, mins } from "@/lib/format";
import { locationProblem } from "@/lib/location";
import type { Lookout } from "@/lib/questions";
import { ROUTE_NAMES, type Mode, type RouteOption } from "@/lib/types";
import { Swatch } from "./lines";
import type { Position } from "./MapView";
import { PlaceList } from "./Results";

/** Foreground-only location: updates stop when the phone locks or the tab is hidden. */
export function usePosition() {
  const [position, setPosition] = useState<Position | null>(null);
  const [problem, setProblem] = useState("");
  const [watching, setWatching] = useState(false);
  const watch = useRef<number | null>(null);

  const clear = () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
  };
  useEffect(() => clear, []);

  function stop() {
    clear();
    setWatching(false);
    setPosition(null);
    setProblem("");
  }

  function start() {
    if (!navigator.geolocation) {
      setProblem("This browser cannot share a location.");
      return;
    }
    clear();
    setWatching(true);
    setProblem("");
    watch.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setProblem("");
        setPosition({ at: [coords.latitude, coords.longitude], accuracy: coords.accuracy });
      },
      (error) => {
        // a denial is final; other errors can recover on their own
        if (error.code === 1) stop();
        setProblem(locationProblem(error.code));
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    );
  }

  return { position, problem, watching, start, stop };
}

interface Props {
  route: RouteOption;
  mode: Mode;
  location: ReturnType<typeof usePosition>;
  onEnd: () => void;
  onBack: () => void;
  lookout: Lookout | null;
  hidden: boolean; // covered by the pocket screen
  onPocket: () => void;
}

export default function Explore({ route, mode, location, onEnd, onBack, lookout, hidden, onPocket }: Props) {
  const { position, problem, watching, start } = location;
  return (
    <section inert={hidden} className="paper flex max-h-[45dvh] min-h-0 flex-col bg-paper lg:max-h-none lg:w-[22rem] lg:shrink-0" aria-label="Your outing">
      <div className="rise safe-x min-h-0 flex-1 overflow-y-auto pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="flex items-center gap-2 font-serif text-2xl" tabIndex={-1} data-map-heading>
            <Swatch kind={route.kind} />
            {ROUTE_NAMES[route.kind]}
          </h1>
          <p className="text-sm tabular-nums text-pencil">
            {km(route.distance)}, about {mins(route.duration)}
          </p>
        </div>

        <p className="mt-1 font-hand text-xl leading-snug text-rust">
          {mode === "cycle"
            ? "Pull over and stop before you look at this screen. Eyes on the road."
            : "Peek only when you need a turning."}
        </p>
        {lookout && <p className="text-sm text-pencil">Looking for: {lookout.find}</p>}
        <button type="button" className="link mr-5 min-h-11 text-[0.95rem]" onClick={onPocket}>
          Put me away
        </button>

        {!watching && (
          <button type="button" className="link min-h-11 text-[0.95rem]" onClick={start}>
            Show where I am
          </button>
        )}
        <p role="status" className="text-sm text-rust">
          {problem}
          {!problem && watching && !position && <span className="text-pencil">Finding you…</span>}
          {!problem && position && position.accuracy > 60 && `Your position is only accurate to about ${Math.round(position.accuracy)} m.`}
        </p>
        {watching && <p className="text-xs text-pencil">Your dot updates only while this page is open on screen.</p>}

        {route.places.length > 0 && (
          <details className="mt-1">
            <summary className="min-h-11 cursor-pointer content-center text-[0.95rem]">
              {route.places.length} {route.places.length === 1 ? "place" : "places"} to look out for
            </summary>
            <PlaceList route={route} />
          </details>
        )}
        <button type="button" className="link min-h-11 text-sm" onClick={onBack}>
          Back to route choices
        </button>
      </div>

      <div className="safe-x safe-bottom pt-2">
        <button type="button" className="btn-main w-full text-lg" onClick={onEnd}>
          End exploration
        </button>
      </div>
    </section>
  );
}
