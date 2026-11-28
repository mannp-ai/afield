"use client";

import { km, mins } from "@/lib/format";
import { ROUTE_NAMES, type Plan, type RouteKind, type RouteOption } from "@/lib/types";
import { order } from "./Hero";
import { Swatch } from "./lines";

const ABOUT: Record<RouteKind, string> = {
  usual: "The direct way.",
  long: "A longer way on real streets and paths.",
  sidequest: "Bent towards places mapped nearby.",
};

export function PlaceList({ route }: { route: RouteOption }) {
  if (!route.places.length) return null;
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {route.places.map((p) => (
        <li key={p.id} className="flex gap-2">
          <span aria-hidden className="mt-[0.45em] size-2 shrink-0 rounded-full border-2 border-ink" />
          <span>
            {p.name} <span className="text-pencil">({p.kind})</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

interface Props {
  plan: Plan;
  selected: RouteKind;
  onSelect: (kind: RouteKind) => void;
  onBack: () => void;
  onStart: () => void;
}

export default function Results({ plan, selected, onSelect, onBack, onStart }: Props) {
  const usual = plan.routes[0];
  const active = plan.routes.find((r) => r.kind === selected) ?? usual;

  return (
    <section className="paper flex min-h-0 flex-col bg-paper lg:w-[26rem] lg:shrink-0" aria-label="Route choices">
      <div className="safe-x flex items-center justify-between pt-2">
        <h1 className="font-serif text-3xl" tabIndex={-1} data-stage-heading>
          Pick your way
        </h1>
        <button type="button" className="link min-h-11 text-sm" onClick={onBack}>
          Change plan
        </button>
      </div>

      <div className="safe-x min-h-0 flex-1 overflow-y-auto">
        <div role="radiogroup" aria-label="Routes" className="divide-y divide-ink/15">
          {plan.routes.map((r, i) => {
            const extra = r.duration - usual.duration;
            const on = r === active;
            return (
              <div key={r.kind} className="rise py-1" style={order(i + 1)}>
                <label className={`relative flex cursor-pointer gap-3 py-2 has-focus-visible:outline-2 has-focus-visible:outline-rust`}>
                  <input type="radio" name="route" className="peer sr-only" checked={on} onChange={() => onSelect(r.kind)} />
                  <span className={`pt-2.5 transition-[translate] duration-300 ${on ? "translate-x-1" : ""}`}>
                    <Swatch kind={r.kind} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="chosen-name font-serif text-2xl leading-tight">
                      {ROUTE_NAMES[r.kind]}
                    </span>
                    <span className="block text-sm text-pencil">{r.wander ? "A longer way, no listed places." : ABOUT[r.kind]}</span>
                  </span>
                  <span className="text-right tabular-nums">
                    <span className="block font-medium">{mins(r.duration)}</span>
                    <span className="block text-sm text-pencil">{km(r.distance)}</span>
                    {r !== usual && (
                      <span className="block font-hand text-lg leading-tight text-rust">
                        {Math.round(extra / 60) > 0 ? `+${mins(extra)}` : "about the same"}
                      </span>
                    )}
                  </span>
                </label>
                {on && (
                  <div className="rise pb-2 pl-[46px]">
                    {r.places.length > 0 && <p className="text-sm text-pencil">Passes close by:</p>}
                    <PlaceList route={r} />
                    {r.wander === "thin-map" && (
                      <a className="link mt-1 inline-flex min-h-11 items-center text-sm" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">
                        Know a spot here? Add it to the map
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {plan.notes.map((note) => (
          <p key={note} className="border-t border-ink/15 py-2 text-sm text-pencil">
            {note}
          </p>
        ))}
        <p className="border-t border-ink/15 py-2 text-xs text-pencil">
          Times are moving time only. Places come from OpenStreetMap; opening hours, safety and access are not checked.
        </p>
      </div>

      <div className="safe-x safe-bottom border-t border-ink/15 pt-3">
        <button type="button" className="btn-main w-full text-lg" onClick={onStart}>
          Set off on {ROUTE_NAMES[active.kind].replace("The", "the")}
        </button>
      </div>
    </section>
  );
}
