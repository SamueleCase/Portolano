import type { HTMLAttributes, ReactNode } from "react";

import { classNames } from "./classNames";
import { CornerFrame, type FrameTone } from "./CornerFrame";
import styles from "./GlassPanel.module.css";

interface GlassPanelProps extends HTMLAttributes<HTMLElement> {
  /**
   * `panel`: the 18 px glass of the window; `inner`: the 14 px session header
   * and tab bar; `menu`: the card of the menu of the restyle (handoff, «Scheda
   * del menu»).
   */
  variant?: "panel" | "inner" | "menu";
  as?: "div" | "section" | "aside" | "header" | "main" | "nav";
  /** The corner frame of the important cards, in its color. */
  frame?: FrameTone | undefined;
  children: ReactNode;
}

/** A surface of panel glass (inventario §2.11, §4.26). */
export function GlassPanel({
  variant = "panel",
  as: Element = "div",
  frame,
  className,
  children,
  ...rest
}: GlassPanelProps) {
  return (
    <Element
      {...rest}
      className={classNames(styles.glass, styles[variant], frame && styles.framed, className)}
    >
      {frame && <CornerFrame tone={frame} />}
      {children}
    </Element>
  );
}
