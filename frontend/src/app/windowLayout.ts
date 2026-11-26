import { useSyncExternalStore } from "react";

import { WINDOW_LAYOUT } from "../design/tokens";

/**
 * How the body of the window is laid out (DEC-051.9): `wide`, the map and the
 * detail card of 356 px; `narrow`, under 1180 px, the card of 320 px;
 * `single`, under 1040 px, no map and the detail in the centre.
 */
export type WindowLayout = "wide" | "narrow" | "single";

/** The layout of a window `width` CSS pixels wide. */
export function layoutAt(width: number): WindowLayout {
  if (width < WINDOW_LAYOUT.singleBelowPx) return "single";
  if (width < WINDOW_LAYOUT.narrowBelowPx) return "narrow";
  return "wide";
}

function subscribe(listener: () => void): () => void {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
}

/**
 * The layout of the window now; a resize renders again only when it crosses
 * one of the widths (the snapshot is the layout, not the width).
 */
export function useWindowLayout(): WindowLayout {
  return useSyncExternalStore(subscribe, () => layoutAt(window.innerWidth));
}
