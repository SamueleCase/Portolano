import { type RefCallback, useCallback } from "react";

import { MOTION } from "../tokens";
import { motionLevel, type MotionLevelStore } from "./motionLevel";
import { pointer, type PointerPosition, type PointerTracker } from "./pointer";
import { type Box, createPointerEffect, type PointerEffect } from "./pointerEffect";

/** How far a magnetic element moves, in CSS pixels. */
export interface Pull {
  x: number;
  y: number;
}

/**
 * The pull of a magnetic element whose box at rest is `box` (handoff,
 * «Bottone magnetico»): within 36 px of its edge it moves by 0.16 of the
 * horizontal and 0.28 of the vertical distance of the pointer from its
 * centre; farther away, or without a pointer, it stays at rest.
 */
export function magnetPull(box: Box, position: PointerPosition | undefined): Pull | undefined {
  if (!position) return undefined;
  const reach = MOTION.magnetReachPx;
  const inside =
    position.x > box.left - reach &&
    position.x < box.left + box.width + reach &&
    position.y > box.top - reach &&
    position.y < box.top + box.height + reach;
  if (!inside) return undefined;
  return {
    x: (position.x - (box.left + box.width / 2)) * MOTION.magnetPullX,
    y: (position.y - (box.top + box.height / 2)) * MOTION.magnetPullY,
  };
}

/** The `translate` an element shows now, also halfway through its transition. */
function currentTranslate(element: HTMLElement): Pull {
  const [x = "0", y = "0"] = getComputedStyle(element).translate.split(" ");
  return { x: Number.parseFloat(x) || 0, y: Number.parseFloat(y) || 0 };
}

function restBox(element: HTMLElement): Box {
  const box = element.getBoundingClientRect();
  const moved = currentTranslate(element);
  return { left: box.left - moved.x, top: box.top - moved.y, width: box.width, height: box.height };
}

function release(element: HTMLElement): void {
  element.style.removeProperty("translate");
}

/**
 * The magnet of the window: it writes the CSS `translate` of its elements,
 * which compose with their own `transform` (the press of a button). The
 * element brings its transition, `translate var(--duration-magnet)
 * var(--ease-out)`: the return to rest takes 250 ms. Nothing moves with
 * «Fermo».
 */
export function createMagnet(
  level: MotionLevelStore = motionLevel,
  tracker: PointerTracker = pointer,
): PointerEffect<HTMLElement> {
  return createPointerEffect<HTMLElement>(
    (elements, position) => {
      const still = level.current() === "reduced";
      // Every box first, every style after: one layout per frame.
      const pulls = [...elements].map(
        (element) => [element, still ? undefined : magnetPull(restBox(element), position)] as const,
      );
      for (const [element, pull] of pulls) {
        if (pull) element.style.translate = `${pull.x.toFixed(1)}px ${pull.y.toFixed(1)}px`;
        else release(element);
      }
    },
    release,
    level,
    tracker,
  );
}

const magnet = createMagnet();

/**
 * Makes the element of the returned ref magnetic while `enabled`. The pointer
 * never passes through React: no render follows it.
 */
export function useMagnet<E extends HTMLElement>(
  enabled = true,
  effect: PointerEffect<HTMLElement> = magnet,
): RefCallback<E> {
  return useCallback(
    (element: E | null) => (element && enabled ? effect.add(element) : undefined),
    [enabled, effect],
  );
}
