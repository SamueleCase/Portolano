import { type RefObject, useLayoutEffect, useRef } from "react";

import { entrance, type MotionProps } from "../design/motion/sequence";

/** The entrance of an element and the ref that has to reach it. */
export interface FirstEntrance<E extends HTMLElement> {
  ref: RefObject<E | null>;
  motion: MotionProps;
}

/**
 * The entrance in sequence of an element only at its first appearance in
 * the window (handoff, «Ingresso in sequenza»): `seenRef` belongs to a
 * component that stays mounted, so the element that comes back (the detail
 * card after a session, the row of the tabs) is in its place at once. It is
 * decided when the element mounts, before it is painted, and kept while it
 * stays, so an entrance is never cut halfway.
 */
export function useFirstEntrance<E extends HTMLElement>(
  seenRef: RefObject<boolean>,
  index: number,
): FirstEntrance<E> {
  const ref = useRef<E>(null);
  useLayoutEffect(() => {
    // Back again: the animation of the entrance does not play.
    if (seenRef.current) ref.current?.style.setProperty("animation-name", "none");
    seenRef.current = true;
  }, [seenRef]);
  return { ref, motion: entrance(index) };
}
