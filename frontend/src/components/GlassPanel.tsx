import type { HTMLAttributes, ReactNode } from "react";

import { spotlightClass, useSpotlight } from "../design/motion/spotlight";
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
  /**
   * The light of the cursor: 22% of the accent, 26% on the card of the menu
   * (handoff, «Scheda del menu»).
   */
  spotlight?: boolean;
  children: ReactNode;
}

/** A surface of panel glass (inventario §2.11, §4.26). */
export function GlassPanel({
  variant = "panel",
  as: Element = "div",
  frame,
  spotlight = false,
  className,
  children,
  ...rest
}: GlassPanelProps) {
  const spotlightRef = useSpotlight<HTMLElement>(spotlight);
  return (
    <Element
      {...rest}
      ref={spotlightRef}
      className={classNames(
        styles.glass,
        styles[variant],
        frame && styles.framed,
        spotlight && spotlightClass(variant === "menu" ? "menu" : "card"),
        className,
      )}
    >
      {frame && <CornerFrame tone={frame} />}
      {children}
    </Element>
  );
}
