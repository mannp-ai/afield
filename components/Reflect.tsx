"use client";

import { useState, type CSSProperties } from "react";
import { pickQuestions, type Lookout } from "@/lib/questions";
import { order } from "./Hero";
import Postcard, { type Outing } from "./Postcard";

interface Props {
  lookout: Lookout | null;
  outing: Outing;
  onAgain: () => void;
}

export default function Reflect({ lookout, outing, onAgain }: Props) {
  // the thing they set out to look for comes back first
  const [questions] = useState(() => (lookout ? [lookout.ask, ...pickQuestions(2)] : pickQuestions(3)));
  return (
    <main className="safe-x safe-bottom mx-auto flex min-h-dvh max-w-xl flex-col pt-[max(2.5rem,env(safe-area-inset-top))] [--step:150ms] motion-reduce:[--step:0ms]">
      <h1 className="rise font-serif text-5xl leading-[0.95]" tabIndex={-1} data-stage-heading>
        Before you go back to everything else.
      </h1>
      <p className="rise mt-3 text-pencil" style={order(1)}>Think them over, or take them to your notebook. There is nothing to type here.</p>

      <ul className="mt-10 space-y-9">
        {questions.map((q, i) => (
          <li key={q} style={order(2.5 + i * 2)} className={`rise font-serif text-[1.75rem] leading-tight ${i === 1 ? "pl-8 italic" : "pr-4"}`}>
            {q}
          </li>
        ))}
      </ul>

      <svg viewBox="0 0 200 24" className="mt-12 w-48" aria-hidden>
        <path d="M3 15c30-14 46 8 76-2s40-12 62 0 36 6 54-4" fill="none" stroke="#b96f50" strokeWidth="2.5" strokeLinecap="round" className="pen" pathLength={1} style={{ "--delay": "1100ms" } as CSSProperties} />
      </svg>
      <p className="rise mt-3 font-hand text-3xl text-rust" style={order(9)}>That’s your sidequest for today.</p>

      {lookout && (
        <div className="rise" style={order(9)}>
          <Postcard lookout={lookout} outing={outing} />
        </div>
      )}

      <button type="button" style={order(8)} className="rise btn-quiet mt-auto mb-6 w-full shrink-0" onClick={onAgain}>
        Start another sidequest
      </button>
    </main>
  );
}
