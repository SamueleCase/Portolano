import type { HTMLAttributes, ReactNode, Ref } from "react";

import { useComposedRef } from "../design/motion/refs";
import { spotlightClass, useSpotlight } from "../design/motion/spotlight";
import styles from "./Card.module.css";
import { classNames } from "./classNames";
import { CornerFrame, type FrameTone } from "./CornerFrame";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** `tinted`: the faint fill of "Credenziale effettiva" and the unsupported box. */
  tinted?: boolean;
  /** `large`: the roomier padding of the cards of the tables (detail, dialogs). */
  large?: boolean;
  /** `warning`: the box "È usata da N nodi" of the delete confirmation. */
  tone?: "plain" | "warning" | "error";
  /** The corner frame of the important cards, in its color. */
  frame?: FrameTone | undefined;
  /** The light of the cursor (handoff, «Scheda con luce del cursore»). */
  spotlight?: boolean;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

/**
 * A card of Organic (handoff, «Elementi ricorrenti»): full on the surface,
 * with the rounded frame of cards and dialogs.
 */
export function Card({
  tinted = false,
  large = false,
  tone = "plain",
  frame,
  spotlight = false,
  className,
  children,
  ref,
  ...rest
}: CardProps) {
  const composedRef = useComposedRef(ref, useSpotlight<HTMLDivElement>(spotlight));
  return (
    <div
      {...rest}
      ref={composedRef}
      className={classNames(
        styles.card,
        tinted && styles.tinted,
        large && styles.large,
        styles[tone],
        spotlight && spotlightClass(),
        className,
      )}
    >
      {frame && <CornerFrame tone={frame} />}
      {children}
    </div>
  );
}
