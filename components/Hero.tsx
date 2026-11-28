"use client";

import Image from "next/image";
import type { CSSProperties } from "react";

export const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** The first screen: one thought, one picture, one quiet way on. */
export default function Hero() {
  return (
    <header className="flex flex-col lg:min-h-[calc(100svh-1.25rem)]">
      <div className="safe-x mx-auto w-full max-w-6xl text-center">
        <p className="rise font-serif text-2xl italic">Afield</p>
        <h1 className="mt-5 font-serif text-[clamp(2.2rem,10.4vw,4.5rem)] leading-[1] tracking-[-0.01em] text-balance lg:mt-10">
          <span className="rise block" style={order(0.5)}>
            Got somewhere to be?
          </span>{" "}
          <span className="rise block" style={order(1.8)}>
            Or just somewhere to go?
          </span>
        </h1>
        <p className="rise mx-auto mt-4 max-w-[34ch] text-[1.05rem] leading-relaxed text-balance text-pencil sm:max-w-none" style={order(3)}>
          Find a different way to get there, and take your time over it.
        </p>
      </div>

      <div className="my-auto py-4 lg:py-6">
        <div className="mx-auto w-full max-w-6xl lg:w-fit">
          <div className="hero-art">
            <Image
              src="/slow-street.webp"
              width={1672}
              height={941}
              preload
              unoptimized
              alt="Someone sits on a low wall under a fig tree with a paper map, looking up. A bicycle, a sleeping cat and a camera are beside them; a café and a domed building are down the street."
              className="mx-auto aspect-square max-h-[52svh] w-full object-cover object-[27%_50%] sm:aspect-[16/9] lg:max-h-[calc(100svh-29rem)] lg:min-h-72 lg:w-auto"
            />
          </div>
        </div>
      </div>

      <div className="rise relative mx-5 sm:mx-auto lg:mb-4" style={order(4)}>
        <svg viewBox="0 0 72 34" className="absolute top-1 right-full mr-3 hidden w-[4.5rem] sm:block" aria-hidden>
          <path className="pen" pathLength={1} style={{ "--delay": "900ms" } as CSSProperties} d="M4 6C14 28 40 30 66 22" fill="none" stroke="#b96f50" strokeWidth="2.2" strokeLinecap="round" />
          <path className="pen" pathLength={1} style={{ "--delay": "1800ms" } as CSSProperties} d="M57 16c4 3 7 4 10 6c-3 2-6 5-8 9" fill="none" stroke="#b96f50" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <a href="#plan" className="btn-quiet cta w-full text-lg sm:px-10">
          Plan a slow way there
          <svg viewBox="0 0 14 16" className="w-3" aria-hidden>
            <path d="M7 2c1 4-1 8 0 12M2 9c2 2 4 3 5 5c1-2 3-3 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </header>
  );
}
