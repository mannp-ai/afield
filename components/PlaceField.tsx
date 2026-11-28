"use client";

import { useId, useRef, useState } from "react";
import type { GeocodeResult, LatLon } from "@/lib/types";

interface Props {
  label: string;
  placeholder: string;
  value: GeocodeResult | null;
  near?: LatLon;
  onChange: (value: GeocodeResult | null) => void;
  children?: React.ReactNode; // extra actions under the empty field
}

/** Search runs only when asked (Enter or Search): the free geocoder forbids autocomplete. */
export default function PlaceField({ label, placeholder, value, near, onChange, children }: Props) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const latest = useRef(0);

  async function search() {
    if (query.trim().length < 3) {
      setProblem("Type at least three characters, then search.");
      return;
    }
    const turn = ++latest.current;
    setBusy(true);
    setProblem("");
    setResults(null);
    try {
      const res = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, near }),
      });
      const body = await res.json();
      if (turn !== latest.current) return;
      if (!res.ok) setProblem(body.error);
      else setResults(body.results);
    } catch {
      if (turn === latest.current) setProblem("You seem to be offline. Check your connection and search again.");
    } finally {
      if (turn === latest.current) setBusy(false);
    }
  }

  if (value) {
    return (
      <div className="rise border-b border-ink/40 pb-2">
        <p className="text-sm text-pencil">{label}</p>
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0">
            <span className="block truncate font-serif text-2xl">{value.label}</span>
            {value.detail && <span className="block truncate text-sm text-pencil">{value.detail}</span>}
          </p>
          <button type="button" className="link min-h-11 shrink-0 text-sm" onClick={() => onChange(null)}>
            Change<span className="sr-only"> {label.toLowerCase()}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="text-sm text-pencil">
        {label}
      </label>
      <div className="flex items-end gap-2">
        <input
          id={id}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          className="field"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
          placeholder={placeholder}
          value={query}
          maxLength={150}
          onChange={(e) => {
            setQuery(e.target.value);
            setResults(null);
            setProblem("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur(); // close the phone keyboard so results are visible
              search();
            }
          }}
        />
        <button type="button" className="btn-quiet shrink-0" onClick={search} disabled={busy}>
          {busy ? "Looking…" : "Search"}
          <span className="sr-only"> for {label.toLowerCase()}</span>
        </button>
      </div>
      <div aria-live="polite">
        {problem && (
          <p id={`${id}-problem`} className="rise mt-2 text-sm text-rust">
            {problem}
          </p>
        )}
        {results?.length === 0 && (
          <p className="rise mt-2 text-sm text-rust">Nothing found. Try adding the neighbourhood or city.</p>
        )}
        {!!results?.length && (
          <>
            <p className="sr-only">{results.length} matches. Pick one.</p>
            <ul className="mt-1 divide-y divide-ink/15">
              {results.map((r, i) => (
                <li key={i} className="rise" style={{ "--i": i * 0.6 } as React.CSSProperties}>
                  <button
                    type="button"
                    className="w-full cursor-pointer py-2.5 text-left transition-colors hover:bg-sand/40 active:bg-sand/70"
                    onClick={() => {
                      onChange(r);
                      setResults(null);
                    }}
                  >
                    <span className="block">{r.label}</span>
                    <span className="block text-sm text-pencil">{r.detail}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-pencil">
              Search by Nominatim, data ©{" "}
              <a className="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
                OpenStreetMap contributors
              </a>
            </p>
          </>
        )}
      </div>
      {children}
    </div>
  );
}
