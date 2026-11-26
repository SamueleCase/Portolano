import { type SVGProps, useCallback, useRef } from "react";

import styles from "./motion.module.css";
import { percent } from "./progress";
import { useFollowedValue } from "./useFollowedValue";

interface TracedPathProps extends Omit<SVGProps<SVGPathElement>, "pathLength" | "ref"> {
  d: string;
  /** The same progress as the counter, 0–100: the share of the path drawn. */
  value: number;
}

/**
 * A path drawn up to `value` percent, in step with a `ProgressCounter` of
 * the same value: the P of the mark while the document loads (handoff,
 * «Caricamento»). The trace under it is the caller's.
 */
export function TracedPath({ value, className, ...rest }: TracedPathProps) {
  const ref = useRef<SVGPathElement>(null);
  const write = useCallback((shown: number) => {
    ref.current?.style.setProperty("stroke-dashoffset", String(1 - shown / 100));
  }, []);
  useFollowedValue(percent(value), write);
  return (
    <path
      {...rest}
      ref={ref}
      pathLength={1}
      className={[styles.traced, className].filter(Boolean).join(" ")}
    />
  );
}
