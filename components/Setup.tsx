"use client";

import { useEffect, useRef, useState } from "react";
import { locationProblem } from "@/lib/location";
import { INTERESTS, MINUTES, type GeocodeResult, type Interest, type Mode } from "@/lib/types";
import Hero from "./Hero";
import { useReveal } from "./motion";
import PlaceField from "./PlaceField";
import RouteLoading from "./RouteLoading";

export interface Choices {
  start: GeocodeResult | null;
  end: GeocodeResult | null;
  mode: Mode;
  minutes: number;
  interests: Interest[];
}

interface Props {
  choices: Choices;
  onChange: (patch: Partial<Choices>) => void;
  onSubmit: () => void;
  busy: boolean;
  problem: string;
}

export default function Setup({ choices, onChange, onSubmit, busy, problem }: Props) {
  const { start, end, mode, minutes, interests } = choices;
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState("");
  const [missing, setMissing] = useState("");

  const form = useRef<HTMLFormElement>(null);
  useReveal(form);

  // coming back to change a plan: land on the form, not the picture
  const returning = Boolean(end);
  const [openedWithPlan] = useState(returning);
  useEffect(() => {
    if (!openedWithPlan) return;
    // after the parent has reset the scroll position
    const frame = requestAnimationFrame(() => document.getElementById("plan")?.scrollIntoView({ behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [openedWithPlan]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setLocationNote("This browser cannot share a location. Type a starting point instead.");
      return;
    }
    setLocating(true);
    setLocationNote("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const rough = coords.accuracy > 100;
        onChange({
          start: {
            label: "Where you are",
            detail: `Accurate to about ${Math.round(coords.accuracy)} m`,
            at: [coords.latitude, coords.longitude],
          },
        });
        setLocationNote(
          rough ? "That fix is rough, so the route may begin on the wrong street. Retry outdoors, or type a starting point." : "",
        );
      },
      (error) => {
        setLocating(false);
        setLocationNote(locationProblem(error.code));
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  }

  return (
    <main className="safe-bottom pt-[max(1.25rem,env(safe-area-inset-top))]">
      <Hero />

      <form
        id="plan"
        ref={form}
        aria-labelledby="plan-heading"
        className="safe-x mx-auto max-w-xl scroll-mt-4 space-y-9 pt-14 pb-8 lg:pt-16"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!start || !end) {
            setMissing(
              !end
                ? "Search for where you’re headed and pick it from the list."
                : "Add a starting point: use your location, or search for one.",
            );
            return;
          }
          setMissing("");
          onSubmit();
        }}
      >
        <h2 id="plan-heading" data-reveal className="font-serif text-4xl leading-tight">
          No hurry. Where to today?
        </h2>
        <div data-reveal className="space-y-9">
        <PlaceField label="Starting from" placeholder="A street, station, landmark" value={start} onChange={(v) => onChange({ start: v })}>
          <button type="button" className="link mt-1 min-h-11 text-[0.95rem]" onClick={useMyLocation} disabled={locating}>
            {locating ? "Finding you…" : "Use my location"}
          </button>
          <p className="text-xs text-pencil">Your browser asks first. It is only used to draw your route.</p>
        </PlaceField>
        {locationNote && (
          <p role="status" className="rise -mt-4 text-sm text-rust">
            {locationNote}
          </p>
        )}

        <PlaceField label="Headed to" placeholder="Where to?" near={start?.at} value={end} onChange={(v) => onChange({ end: v })} />
        </div>

        <div data-reveal className="space-y-9">

        <fieldset>
          <legend className="mb-1 font-serif text-2xl">How are you going?</legend>
          <div className="flex gap-1">
            {(["walk", "cycle"] as const).map((m) => (
              <label key={m} className="choice">
                <input type="radio" name="mode" checked={mode === m} onChange={() => onChange({ mode: m })} />
                {m === "walk" ? "Walking" : "Cycling"}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1 font-serif text-2xl">How long have you got?</legend>
          <div className="grid grid-cols-4 gap-1 sm:flex">
            {MINUTES.map((m) => (
              <label key={m} className="choice justify-center px-1 whitespace-nowrap sm:px-3.5">
                <input type="radio" name="minutes" checked={minutes === m} onChange={() => onChange({ minutes: m })} />
                {m} min
              </label>
            ))}
          </div>
        </fieldset>

        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-serif text-2xl">
            Anything you’d like to pass?
            <span className="font-sans text-sm text-pencil">{interests.length ? `${interests.length} chosen` : "optional"}</span>
            <span aria-hidden className="ml-auto text-xl group-open:rotate-45">
              +
            </span>
          </summary>
          <fieldset className="mt-2">
            <legend className="sr-only">Things you would like to pass</legend>
            <div className="flex flex-wrap gap-1">
              {(Object.keys(INTERESTS) as Interest[]).map((i) => (
                <label key={i} className="choice text-[0.95rem]">
                  <input
                    type="checkbox"
                    checked={interests.includes(i)}
                    onChange={(e) =>
                      onChange({ interests: e.target.checked ? [...interests, i] : interests.filter((x) => x !== i) })
                    }
                  />
                  {INTERESTS[i]}
                </label>
              ))}
            </div>
          </fieldset>
        </details>
        </div>

        <div data-reveal>
          <button type="submit" className="btn-main w-full text-lg" disabled={busy}>
            {busy ? "Walking the options…" : "Find a sidequest"}
          </button>
          {busy && <RouteLoading />}
          <p role="status" className="mt-2 min-h-5 text-sm text-rust">
            {busy ? (
              <span className="sr-only">Finding routes. This can take up to half a minute.</span>
            ) : (
              <span key={missing || problem} className="rise inline-block">
                {missing || problem}
              </span>
            )}
          </p>
        </div>

        <footer className="border-t border-ink/15 pt-4 text-xs leading-relaxed text-pencil">
          No account, no history, nothing saved. Your search and route points go to community map services run on{" "}
          <a className="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
            OpenStreetMap
          </a>{" "}
          data to work out the answer.
        </footer>
      </form>
    </main>
  );
}
