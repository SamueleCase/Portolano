import type { ReactNode } from "react";

import styles from "./motion.module.css";

/**
 * One turn in 60, 100 or 150 s (handoff, «Orbita»: 60–150 s); `inner`, the
 * inner orbit of the map, in 70 s; the dashed circles of the map turning on
 * themselves, `placeholder` in 16 s (S9) and `unsupported` in 18 s (S11).
 */
export type OrbitPeriod = "placeholder" | "unsupported" | "short" | "inner" | "medium" | "long";

interface OrbitProps {
  /** The centre of the turn, in the units of the SVG. */
  cx: number;
  cy: number;
  period?: OrbitPeriod;
  /** Counterclockwise: orbits next to each other turn in opposite directions. */
  reverse?: boolean;
  className?: string;
  /** The circle of the orbit and what rides on it. */
  children: ReactNode;
}

/**
 * An orbit (handoff, «Orbita»): an SVG group that turns linearly around
 * (`cx`, `cy`) forever. With «Fermo» it stands still where it is.
 */
export function Orbit({
  cx,
  cy,
  period = "medium",
  reverse = false,
  className,
  children,
}: OrbitProps) {
  return (
    <g
      className={[styles.orbit, styles[period], reverse && styles.reverse, className]
        .filter(Boolean)
        .join(" ")}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
    >
      {children}
    </g>
  );
}
