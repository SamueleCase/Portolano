import type { CSSProperties } from "react";

import { MOTION } from "../tokens";
import styles from "./motion.module.css";

/** A class and the custom properties it reads, to spread on any element, SVG included. */
export interface MotionProps {
  className: string;
  style: CSSProperties & Record<`--${string}`, string>;
}

/**
 * The entrance in sequence of the element at `index` (handoff, «Ingresso in
 * sequenza»): `opacity` 0→1 and `translateY` 24 px→0 in 850 ms, after
 * 250 ms + index × 80 ms. It plays when the element mounts; with «Fermo» the
 * element is in place at once. The caller numbers its elements.
 */
export function entrance(index: number): MotionProps {
  return {
    className: styles.entrance ?? "",
    style: { "--entrance-index": String(Math.max(0, index)) },
  };
}

/** The own delay of a line, within the 0–1500 ms of the handoff. */
function ownDelay(delayMs: number): Record<"--draw-delay", string> {
  return { "--draw-delay": `${Math.min(MOTION.drawOwnDelayMaxMs, Math.max(0, delayMs))}ms` };
}

/**
 * A dash of HTML that draws itself like a line (the numbered section label):
 * 1500 ms after 450 ms + `delayMs`; with «Fermo» it is drawn at once.
 */
export function drawnDash(delayMs = 0): MotionProps {
  return { className: styles.dash ?? "", style: ownDelay(delayMs) };
}

/** The class and delay of an SVG path that draws itself (`DrawnLine`). */
export function drawnLine(delayMs = 0): MotionProps {
  return { className: styles.line ?? "", style: ownDelay(delayMs) };
}
