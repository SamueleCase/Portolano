import { type RefCallback, useCallback } from "react";

import { pointer, type PointerPosition, type PointerTracker } from "./pointer";
import { type Box, createPointerEffect, type PointerEffect } from "./pointerEffect";
import styles from "./spotlight.module.css";

/** The point of `box` under the pointer, from its top-left corner; none outside. */
export function spotlightPoint(
  box: Box,
  position: PointerPosition | undefined,
): PointerPosition | undefined {
  if (!position) return undefined;
  const x = position.x - box.left;
  const y = position.y - box.top;
  return x > 0 && x < box.width && y > 0 && y < box.height ? { x, y } : undefined;
}

function switchOff(element: HTMLElement): void {
  element.style.removeProperty("--spot-x");
  element.style.removeProperty("--spot-y");
}

/**
 * The light of the cursor (handoff, «Scheda con luce del cursore»): it moves
 * the centre of the gradient of `spotlight.module.css` to the pointer while
 * the pointer is inside the element, and switches it off outside. It stays
 * with «Fermo»: it moves nothing on the screen, as the hover of a row.
 */
export function createSpotlight(tracker: PointerTracker = pointer): PointerEffect<HTMLElement> {
  return createPointerEffect<HTMLElement>(
    (elements, position) => {
      const points = [...elements].map(
        (element) => [element, spotlightPoint(element.getBoundingClientRect(), position)] as const,
      );
      for (const [element, point] of points) {
        if (point) {
          element.style.setProperty("--spot-x", `${point.x.toFixed(0)}px`);
          element.style.setProperty("--spot-y", `${point.y.toFixed(0)}px`);
        } else {
          switchOff(element);
        }
      }
    },
    switchOff,
    tracker,
  );
}

const spotlight = createSpotlight();

/** The class of a card with the light: 22% of the accent, or 26% on the card of the menu. */
export function spotlightClass(tone: "card" | "menu" = "card"): string {
  return [styles.spotlight, tone === "menu" && styles.menu].filter(Boolean).join(" ");
}

/**
 * Lights the element of the returned ref under the cursor while `enabled`;
 * the element also needs `spotlightClass()`. No render follows the pointer.
 */
export function useSpotlight<E extends HTMLElement>(
  enabled = true,
  effect: PointerEffect<HTMLElement> = spotlight,
): RefCallback<E> {
  return useCallback(
    (element: E | null) => (element && enabled ? effect.add(element) : undefined),
    [enabled, effect],
  );
}
