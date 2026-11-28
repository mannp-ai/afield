"use client";

import { useEffect, useRef } from "react";
import type { Lookout } from "@/lib/questions";
import type { Mode } from "@/lib/types";
import { order } from "./Hero";

interface Props {
  lookout: Lookout;
  mode: Mode;
  onAnother: () => void;
  onMap: () => void;
  onEnd: () => void;
}

/** The screen to leave behind: one thing to look for, and the map a tap away. */
export default function Pocket({ lookout, mode, onAnother, onMap, onEnd }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <section className="paper safe-x safe-bottom fixed inset-0 z-[2000] overflow-y-auto bg-paper" aria-labelledby="pocket-heading">
      <div className="mx-auto flex min-h-full max-w-md flex-col pt-[max(2.5rem,env(safe-area-inset-top))] text-center">
        <h1 ref={heading} id="pocket-heading" tabIndex={-1} data-stage-heading className="rise font-serif text-6xl leading-none">
          Put me away.
        </h1>
        {mode === "cycle" && (
          <p className="rise mt-4 text-rust" style={order(1)}>
            Eyes on the road. Stop somewhere safe before you look around or look here.
          </p>
        )}

        <div className="my-auto py-10">
          <p className="rise text-sm text-pencil" style={order(3)}>
            One thing to look for
          </p>
          <p key={lookout.find} aria-live="polite" className="rise mt-3 font-serif text-[2rem] leading-tight text-balance italic" style={order(4)}>
            {lookout.find}
          </p>
          <button type="button" className="link mt-3 min-h-11 text-sm" onClick={onAnother}>
            Give me a different one
          </button>
        </div>

        <div className="rise space-y-3" style={order(5)}>
          <button type="button" className="btn-quiet w-full" onClick={onMap}>
            Show the map
          </button>
          <button type="button" className="btn-main w-full" onClick={onEnd}>
            End exploration
          </button>
          <p className="text-xs text-pencil">
            You can lock your phone. If your browser reloads this page, though, the outing is forgotten.
          </p>
        </div>
      </div>
    </section>
  );
}
