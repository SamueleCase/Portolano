import type { ReactNode } from "react";

import { drawnDash } from "../design/motion/sequence";
import { classNames } from "./classNames";
import type { FrameTone } from "./CornerFrame";
import styles from "./GroupHeader.module.css";

interface GroupHeaderProps {
  level?: 2 | 3 | 4;
  /**
   * The number of the section, shown as `01`: the numbering starts again in
   * each card (handoff, «Elementi ricorrenti»). Decoration: the name is the
   * heading.
   */
  number?: number | undefined;
  /** The color of the number and the dash. */
  tone?: FrameTone;
  children: ReactNode;
}

/**
 * The numbered section label of the restyle: `01`, a dash, the name in
 * uppercase 11 px/700 ("ROTTA", "CREDENZIALE EFFETTIVA"). A real heading at
 * `level`. The dash draws itself when the label mounts (handoff, «Linea che
 * si disegna»), and is already drawn with «Fermo».
 */
export function GroupHeader({ level = 3, number, tone = "accent", children }: GroupHeaderProps) {
  const Heading = `h${level}` as const;
  const draw = drawnDash();
  return (
    <Heading className={classNames(styles.header, tone === "accent-2" && styles.accent2)}>
      {number !== undefined && (
        <span className={styles.number} aria-hidden="true">
          {String(number).padStart(2, "0")}
        </span>
      )}
      <span
        className={classNames(styles.dash, draw.className)}
        style={draw.style}
        aria-hidden="true"
      />
      <span>{children}</span>
    </Heading>
  );
}
