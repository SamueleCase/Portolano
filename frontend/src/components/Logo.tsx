import type { ReactNode, SVGProps } from "react";

import { texts } from "../i18n/it";
import { classNames } from "./classNames";
import styles from "./Logo.module.css";

/**
 * The route of the mark «Rotta» on its grid of 64 (handoff, «Logo e icona»):
 * a P from the start at the foot, up the stem and round the bowl to the
 * arrival in the middle of the stem.
 */
export const MARK_ROUTE = "M20 54V12h15a11 11 0 0 1 0 22H20";

/**
 * The cuts of the mark: `small` is for sizes under 32 px, where the route
 * and the nodes are fuller (stroke 7.5 and r 8.5 instead of 5.5 and 7). The
 * stroke comes from the tokens; the radius is drawing, like the route.
 */
export type MarkCut = "normal" | "small";

const NODE_RADIUS: Record<MarkCut, number> = { normal: 7, small: 8.5 };

interface LogoMarkProps extends Omit<SVGProps<SVGSVGElement>, "children" | "ref"> {
  cut?: MarkCut;
  /**
   * Drawn in place of the route, under the nodes: the loading draws there
   * the trace of the P and the stroke that goes along it.
   */
  route?: ReactNode;
}

/**
 * The mark alone: the start in the color of the text, the route and its two
 * waypoints in the accent, the arrival in the second accent (handoff, «Logo
 * e icona»). The caller gives its size and, if it is not decoration, a name.
 */
export function LogoMark({ cut = "normal", route, className, ...rest }: LogoMarkProps) {
  const r = NODE_RADIUS[cut];
  return (
    <svg
      viewBox="0 0 64 64"
      {...rest}
      className={classNames(styles.mark, cut === "small" && styles.small, className)}
    >
      {route ?? <path d={MARK_ROUTE} className={styles.route} />}
      <circle cx="20" cy="54" r={r} className={styles.start} />
      <circle cx="20" cy="12" r={r} className={styles.waypoint} />
      <circle cx="46" cy="23" r={r} className={styles.waypoint} />
      <circle cx="20" cy="34" r={r} className={styles.arrival} />
    </svg>
  );
}

interface LogoProps {
  /** `toolbar`: mark 24 px and wordmark 18 px; `first-run`: 30 px and 22 px. */
  size?: "toolbar" | "first-run";
  /** Shows the "Portolano" wordmark next to the mark. */
  wordmark?: boolean;
}

/**
 * The logo «Rotta» (handoff, «Logo e icona»): the mark, in its small cut at
 * both sizes (under 32 px), and the name in Caprasimo next to it, as text.
 * Without the name the mark is an image named "Portolano".
 */
export function Logo({ size = "toolbar", wordmark = true }: LogoProps) {
  return (
    <span className={classNames(styles.logo, size === "first-run" && styles.large)}>
      <LogoMark
        cut="small"
        className={styles.logoMark}
        {...(wordmark
          ? { "aria-hidden": true }
          : { role: "img", "aria-label": texts.components.logo.name })}
      />
      {wordmark && <span className={styles.wordmark}>{texts.components.logo.wordmark}</span>}
    </span>
  );
}
