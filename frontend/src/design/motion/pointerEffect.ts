import type { MotionLevelStore } from "./motionLevel";
import { pointer, type PointerPosition, type PointerTracker } from "./pointer";

/** The box of an element in the viewport, as `getBoundingClientRect` gives it. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The elements one effect of the pointer updates. */
export interface PointerEffect<E extends Element> {
  /** Follows the pointer with `element` until the returned function is called. */
  add(element: E): () => void;
}

/**
 * Updates a set of elements from the pointer, at most once per frame: `apply`
 * gets them all at once, so that it can read every box before it writes any
 * style; `reset` takes the effect off an element that leaves the set. It
 * applies again when `level` changes, with the pointer where it is, so that
 * «Fermo» takes effect at once and not at the next move. The effect listens
 * to pointer and level only while it has elements.
 */
export function createPointerEffect<E extends Element>(
  apply: (elements: ReadonlySet<E>, position: PointerPosition | undefined) => void,
  reset: (element: E) => void,
  level: MotionLevelStore,
  tracker: PointerTracker = pointer,
): PointerEffect<E> {
  const elements = new Set<E>();
  let stop: (() => void) | undefined;
  const update = (position: PointerPosition | undefined) => {
    apply(elements, position);
  };
  const listen = () => {
    const stopPointer = tracker.subscribe(update);
    const stopLevel = level.subscribe(() => {
      update(tracker.position());
    });
    return () => {
      stopPointer();
      stopLevel();
    };
  };
  return {
    add(element) {
      elements.add(element);
      stop ??= listen();
      return () => {
        elements.delete(element);
        reset(element);
        if (elements.size === 0) {
          stop?.();
          stop = undefined;
        }
      };
    },
  };
}
