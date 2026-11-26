/** A position of the pointer in the coordinates of the viewport (`clientX`, `clientY`). */
export interface PointerPosition {
  x: number;
  y: number;
}

/**
 * The pointer of a window, outside React (handoff, «Stato»): one passive
 * `pointermove` listener for the whole window, which only stores the
 * position. The effects that follow the pointer (magnet, light of the
 * cursor) get it at most once per animation frame; the constellation reads
 * it in its own loop.
 */
export interface PointerTracker {
  /** The last position, `undefined` before any move or after the pointer left the window. */
  position(): PointerPosition | undefined;
  /**
   * Keeps the position up to date until the returned function is called. The
   * listener stays on the window while anyone tracks or subscribes.
   */
  track(): () => void;
  /** Calls `listener` in the next animation frame after the pointer moved or left. */
  subscribe(listener: (position: PointerPosition | undefined) => void): () => void;
}

/** The tracker of `target`. */
export function createPointerTracker(target: Window): PointerTracker {
  let position: PointerPosition | undefined;
  let users = 0;
  let frame: number | undefined;
  const listeners = new Set<(position: PointerPosition | undefined) => void>();

  const flush = () => {
    frame = undefined;
    listeners.forEach((listener) => {
      listener(position);
    });
  };
  const schedule = () => {
    if (frame === undefined && listeners.size > 0) {
      frame = target.requestAnimationFrame(flush);
    }
  };
  const move = (event: PointerEvent) => {
    position = { x: event.clientX, y: event.clientY };
    schedule();
  };
  const leave = () => {
    position = undefined;
    schedule();
  };
  const root = target.document.documentElement;

  const retain = () => {
    users += 1;
    if (users === 1) {
      target.addEventListener("pointermove", move, { passive: true });
      root.addEventListener("pointerleave", leave, { passive: true });
    }
    let retained = true;
    return () => {
      if (!retained) return;
      retained = false;
      users -= 1;
      if (users === 0) {
        target.removeEventListener("pointermove", move);
        root.removeEventListener("pointerleave", leave);
        position = undefined;
      }
    };
  };

  return {
    position: () => position,
    track: retain,
    subscribe(listener) {
      listeners.add(listener);
      const release = retain();
      return () => {
        listeners.delete(listener);
        release();
        if (listeners.size === 0 && frame !== undefined) {
          target.cancelAnimationFrame(frame);
          frame = undefined;
        }
      };
    },
  };
}

/** The pointer of the window. */
export const pointer = createPointerTracker(window);
