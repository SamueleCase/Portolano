import type { SVGProps } from "react";

import { drawnLine } from "./sequence";

interface DrawnLineProps extends Omit<SVGProps<SVGPathElement>, "pathLength" | "ref"> {
  d: string;
  /** Its own delay, 0–1500 ms, after the 450 ms of every line. */
  delay?: number;
}

/**
 * A line that draws itself (handoff, «Linea che si disegna»): a path whose
 * `stroke-dashoffset` goes from its length to 0 in 1500 ms when it mounts.
 * With «Fermo» it is already drawn. Stroke and colour are the caller's.
 */
export function DrawnLine({ delay = 0, className, style, ...rest }: DrawnLineProps) {
  const motion = drawnLine(delay);
  return (
    <path
      {...rest}
      // The length the dashes count in, whatever the real one: no measure.
      pathLength={1}
      className={[motion.className, className].filter(Boolean).join(" ")}
      style={{ ...style, ...motion.style }}
    />
  );
}
