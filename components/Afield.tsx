"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { pickLookout, type Lookout } from "@/lib/questions";
import type { Plan, RouteKind } from "@/lib/types";
import Explore, { usePosition } from "./Explore";
import type { Position } from "./MapView";
import Pocket from "./Pocket";
import type { Outing } from "./Postcard";
import Reflect from "./Reflect";
import Results from "./Results";
import Setup, { type Choices } from "./Setup";

// Leaflet needs the browser, and is only downloaded once there is a route to draw.
const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center text-pencil">Unfolding the map…</p>,
});

type Stage = "setup" | "routes" | "explore" | "reflect";

const BLANK: Choices = { start: null, end: null, mode: "walk", minutes: 30, interests: [] };

/** Everything lives in this component's memory. Closing the tab forgets it. */
export default function Afield() {
  const [stage, setStage] = useState<Stage>("setup");
  const [choices, setChoices] = useState<Choices>(BLANK);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [selected, setSelected] = useState<RouteKind>("usual");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [lookout, setLookout] = useState<Lookout | null>(null);
  const request = useRef<AbortController | null>(null);
  // memory only: when they set off, and what the postcard needs
  const setOffAt = useRef(0);
  const [outing, setOuting] = useState<Outing | null>(null);

  // move focus and scroll to the top of each new stage
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>("[data-stage-heading]")?.focus({ preventScroll: true });
  }, [stage]);

  const change = (patch: Partial<Choices>) => {
    // anything that changes the question makes an in-flight answer stale
    request.current?.abort();
    setBusy(false);
    setProblem("");
    setChoices((c) => ({ ...c, ...patch }));
  };

  async function findRoutes() {
    const { start, end, mode, minutes, interests } = choices;
    if (!start || !end) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setProblem("");
    const timer = setTimeout(() => controller.abort("timeout"), 65_000);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start: start.at, end: end.at, mode, minutes, interests }),
        signal: controller.signal,
      });
      const body = await res.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!res.ok || !body?.routes?.length) {
        setProblem(body?.error ?? "Routes are unavailable right now. Try again in a minute.");
        return;
      }
      const found = body as Plan;
      setPlan(found);
      setOffAt.current = 0;
      setSelected(found.routes[found.routes.length - 1].kind);
      setStage("routes");
    } catch {
      if (controller.signal.reason === "timeout") setProblem("The map services took too long. Try again in a minute.");
      else if (!controller.signal.aborted) setProblem("You seem to be offline. Check your connection and try again.");
    } finally {
      clearTimeout(timer);
      if (request.current === controller) setBusy(false);
    }
  }

  if (stage === "setup" || !plan || !choices.start || !choices.end) {
    return <Setup choices={choices} onChange={change} onSubmit={findRoutes} busy={busy} problem={problem} />;
  }

  if (stage === "reflect" && outing) {
    return (
      <Reflect
        lookout={lookout}
        outing={outing}
        onAgain={() => {
          setLookout(null);
          setChoices(BLANK);
          setPlan(null);
          setStage("setup");
        }}
      />
    );
  }

  return (
    <Journey
      plan={plan}
      choices={choices}
      selected={selected}
      exploring={stage === "explore"}
      onSelect={setSelected}
      onStage={(next) => {
        if (next === "explore") setOffAt.current ||= Date.now();
        if (next === "reflect") {
          const route = plan.routes.find((r) => r.kind === selected) ?? plan.routes[0];
          setOuting({
            route: route.geometry,
            mode: choices.mode,
            minutes: Math.round((Date.now() - setOffAt.current) / 60_000),
          });
        }
        setStage(next);
      }}
      lookout={lookout}
      onLookout={setLookout}
    />
  );
}

interface JourneyProps {
  plan: Plan;
  choices: Choices;
  selected: RouteKind;
  exploring: boolean;
  onSelect: (kind: RouteKind) => void;
  onStage: (stage: Stage) => void;
  lookout: Lookout | null;
  onLookout: (lookout: Lookout) => void;
}

/** Route choice and exploration share one map, so tiles are not re-requested between them. */
function Journey({ plan, choices, selected, exploring, onSelect, onStage, lookout, onLookout }: JourneyProps) {
  // setting off opens the pocket screen; the map is there when asked for
  const [pocket, setPocket] = useState(true);
  const away = exploring && pocket && lookout !== null;
  const location = usePosition();
  const route = plan.routes.find((r) => r.kind === selected) ?? plan.routes[0];
  const position: Position | null = exploring ? location.position : null;

  return (
    <main className="flex h-dvh flex-col lg:flex-row-reverse">
      {away && (
        <Pocket
          lookout={lookout}
          mode={choices.mode}
          onAnother={() => onLookout(pickLookout(lookout))}
          onMap={() => {
            setPocket(false);
            // after the map side stops being inert
            requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-map-heading]")?.focus({ preventScroll: true }));
          }}
          onEnd={() => onStage("reflect")}
        />
      )}
      <div className="isolate min-h-[34dvh] flex-1" inert={away}>
        <MapView
          routes={plan.routes}
          selected={route.kind}
          start={choices.start!.at}
          end={choices.end!.at}
          position={position}
          exploring={exploring}
          routing={plan.routing}
        />
      </div>
      {exploring ? (
        <Explore
          route={route}
          mode={choices.mode}
          location={location}
          lookout={lookout}
          hidden={away}
          onPocket={() => setPocket(true)}
          onEnd={() => onStage("reflect")}
          onBack={() => {
            location.stop();
            onStage("routes");
          }}
        />
      ) : (
        <div className="flex max-h-[58dvh] min-h-0 flex-col lg:max-h-none">
          <Results
            plan={plan}
            selected={route.kind}
            onSelect={onSelect}
            onBack={() => onStage("setup")}
            onStart={() => {
              if (!lookout) onLookout(pickLookout());
              setPocket(true);
              onStage("explore");
            }}
          />
        </div>
      )}
    </main>
  );
}
