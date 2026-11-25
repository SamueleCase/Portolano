import { classNames } from "./classNames";
import styles from "./CornerFrame.module.css";

/** The colors a corner frame takes: the accent or the second accent (sage). */
export type FrameTone = "accent" | "accent-2";

const toneClass: Record<FrameTone, string | undefined> = {
  accent: styles.accent,
  "accent-2": styles.accent2,
};

/**
 * The corner frame of the important cards (handoff, «Elementi ricorrenti»):
 * the top-left and bottom-right corners, drawn over the card. Its parent has
 * to be positioned. Decoration only: hidden from assistive technologies and
 * from the pointer.
 */
export function CornerFrame({ tone = "accent" }: { tone?: FrameTone }) {
  return (
    <span className={classNames(styles.frame, toneClass[tone])} aria-hidden="true">
      <span className={classNames(styles.corner, styles.start)} />
      <span className={classNames(styles.corner, styles.end)} />
    </span>
  );
}
