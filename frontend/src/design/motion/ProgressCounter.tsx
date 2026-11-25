import { type HTMLAttributes, useCallback, useRef } from "react";

import styles from "./motion.module.css";
import { formatPercent, percent } from "./progress";
import { useFollowedValue } from "./useFollowedValue";

interface ProgressCounterProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** The real progress, 0–100: the counter follows it, never leads it. */
  value: number;
}

/**
 * The loading counter (handoff, «Contatore di caricamento»): `000%` to
 * `100%` in tabular figures, following `value` (DEC-051.7: the real steps of
 * the loading). It glides to each new value, at once with «Fermo». Its
 * text is written outside React, so no render follows the count; the
 * caller gives size, font and, if it is the only sign of the progress, a
 * role.
 */
export function ProgressCounter({ value, className, ...rest }: ProgressCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const write = useCallback((shown: number) => {
    if (ref.current) ref.current.textContent = formatPercent(shown);
  }, []);
  useFollowedValue(percent(value), write);
  return (
    <span {...rest} ref={ref} className={[styles.counter, className].filter(Boolean).join(" ")} />
  );
}
