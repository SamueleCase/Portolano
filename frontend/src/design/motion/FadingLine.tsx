import type { CSSProperties, SVGProps } from "react";

import { MOTION } from "../tokens";
import styles from "./motion.module.css";

interface FadingLineProps extends Omit<SVGProps<SVGPathElement>, "ref"> {
  d: string;
  /** Its own delay, 0–1500 ms, after the 450 ms of every line. */
  delay?: number;
}

/**
 * A dashed line (a preview, a link still to be made): its dashes are its
 * own, so it cannot draw itself like `DrawnLine`; it fades in in 600 ms
 * after the delay of the lines (handoff, «Movimento»). With «Fermo» it is
 * there at once. Stroke, dashes and colour are the caller's.
 */
export function FadingLine({ delay = 0, className, style, ...rest }: FadingLineProps) {
  const own = Math.min(MOTION.drawOwnDelayMaxMs, Math.max(0, delay));
  const timing: CSSProperties & Record<"--draw-delay", string> = {
    ...style,
    "--draw-delay": `${own}ms`,
  };
  return (
    <path {...rest} className={[styles.fade, className].filter(Boolean).join(" ")} style={timing} />
  );
}
