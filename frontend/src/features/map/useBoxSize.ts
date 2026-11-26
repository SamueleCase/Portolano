import { type RefObject, useLayoutEffect, useState } from "react";

export interface BoxSize {
  width: number;
  height: number;
}

/**
 * The size of the box of `ref`, in whole CSS pixels, again whenever it
 * changes (the window resized, a strip opened under the map); `null` while
 * it has none (hidden under 1040 px, or in jsdom).
 */
export function useBoxSize(ref: RefObject<HTMLElement | null>): BoxSize | null {
  const [size, setSize] = useState<BoxSize | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => {
      const box = element.getBoundingClientRect();
      const width = Math.round(box.width);
      const height = Math.round(box.height);
      setSize((previous) => {
        if (width <= 0 || height <= 0) return null;
        return previous?.width === width && previous.height === height
          ? previous
          : { width, height };
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [ref]);
  return size;
}
