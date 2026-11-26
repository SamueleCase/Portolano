import type { PointerPosition, PointerTracker } from "./pointer";

/** A pointer the tests move by hand, one frame per `moveTo`. */
export class ManualPointer implements PointerTracker {
  private current: PointerPosition | undefined;
  private listeners = new Set<(position: PointerPosition | undefined) => void>();

  position = () => this.current;
  track = () => () => undefined;
  subscribe = (listener: (position: PointerPosition | undefined) => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  subscribers(): number {
    return this.listeners.size;
  }

  moveTo(position: PointerPosition | undefined): void {
    this.current = position;
    this.listeners.forEach((listener) => {
      listener(position);
    });
  }
}

/**
 * An element in the document whose box in the viewport is `box`, as jsdom has
 * no layout. In the document, so that it has a computed style.
 */
export function placedElement(box: { left: number; top: number; width: number; height: number }) {
  const element = document.createElement("div");
  document.body.append(element);
  element.getBoundingClientRect = () =>
    DOMRect.fromRect({ x: box.left, y: box.top, width: box.width, height: box.height });
  return element;
}
