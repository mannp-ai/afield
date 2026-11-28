"use client";

import { useEffect, type RefObject } from "react";

/** Reveal [data-reveal] children as they scroll into view. Anything already visible is left alone. */
export function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!root.current || !("IntersectionObserver" in window)) return;
    const waiting = [...root.current.querySelectorAll<HTMLElement>("[data-reveal]")].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight * 0.92,
    );
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.revealState = "in";
          watcher.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of waiting) {
      el.dataset.revealState = "wait";
      watcher.observe(el);
    }
    return () => {
      watcher.disconnect();
      for (const el of waiting) delete el.dataset.revealState;
    };
  }, [root]);
}
