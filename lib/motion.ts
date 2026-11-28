// Script-side mirror of the tokens in app/motion.css.
export const MOTION = {
  draw: 950, // ms, route line drawn on the map
  drawDelay: 120,
  easePen: "cubic-bezier(0.45, 0.05, 0.35, 1)",
  mapPan: 0.5, // seconds, Leaflet's unit
} as const;

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
