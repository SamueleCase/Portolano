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
 * style; `reset` takes the effect off an element that leaves the set. The
 * effect listens to the pointer only while it has elements.
 */
export function createPointerEffect<E extends Element>(
  apply: (elements: ReadonlySet<E>, position: PointerPosition | undefined) => void,
  reset: (element: E) => void,
  tracker: PointerTracker = pointer,
): PointerEffect<E> {
  const elements = new Set<E>();
  let unsubscribe: (() => void) | undefined;
  const update = (position: PointerPosition | undefined) => {
    apply(elements, position);
  };
  return {
    add(element) {
      elements.add(element);
      unsubscribe ??= tracker.subscribe(update);
      return () => {
        elements.delete(element);
        reset(element);
        if (elements.size === 0) {
          unsubscribe?.();
          unsubscribe = undefined;
        }
      };
    },
  };
}
