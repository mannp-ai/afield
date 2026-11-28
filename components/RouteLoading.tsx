"use client";

import { useEffect, useRef, useState } from "react";

// What is true at each point of the wait. The server does not report progress, so none is claimed.
const MESSAGES = [
  { after: 0, text: "Asking for the direct way, a longer one and places nearby." },
  { after: 7_000, text: "The free map services answer one question at a time." },
  { after: 18_000, text: "Still waiting. The place servers can be slow." },
];

export default function RouteLoading() {
  const [step, setStep] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
    const timers = MESSAGES.slice(1).map((m, i) => setTimeout(() => setStep(i + 1), m.after));
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div ref={ref} className="rise pt-2 pb-1">
      <svg viewBox="0 0 280 56" className="mx-auto w-full max-w-xs" aria-hidden>
        <path d="M18 40L258 16" fill="none" stroke="#77766d" strokeWidth="2" strokeDasharray="1 8" strokeLinecap="round" />
        <path className="seeking" pathLength={1} d="M18 40C44 56 62 14 96 22s22 32 62 24s26-40 56-36s26 12 44 6" fill="none" stroke="#a85536" strokeWidth="3" strokeLinecap="round" />
        <circle cx="18" cy="40" r="5" fill="#292820" />
        <path d="M253 11l10 10M263 11l-10 10" stroke="#292820" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <p key={step} className="rise mt-1 text-center text-sm text-pencil">
        {MESSAGES[step].text}
      </p>
    </div>
  );
}
