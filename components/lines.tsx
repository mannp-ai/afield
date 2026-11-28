import type { RouteKind } from "@/lib/types";

/** One line style per route, shared by the map and the list so they can be matched without colour alone. */
export const LINE: Record<RouteKind, { color: string; dashArray?: string }> = {
  usual: { color: "#4f4e47", dashArray: "2 10" },
  long: { color: "#59634b", dashArray: "14 9" },
  sidequest: { color: "#a85536" },
};

export function Swatch({ kind }: { kind: RouteKind }) {
  return (
    <svg width="34" height="10" viewBox="0 0 34 10" aria-hidden>
      <path
        d="M3 5h28"
        stroke={LINE[kind].color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={kind === "usual" ? "1 8" : kind === "long" ? "8 7" : undefined}
      />
    </svg>
  );
}
