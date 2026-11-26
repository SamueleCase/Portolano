import { type RefObject, useEffect, useRef, useState } from "react";

/** What has the focus now, if it is an element. */
function focused(): HTMLElement | null {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

/**
 * The keyboard of a page of the window (DEC-051.12): the focus enters the
 * page when it opens and goes back where it was when it closes; Esc closes
 * it, as it closed the dialog of before. A dialog over the page keeps its
 * own Esc: it stops the key before it reaches the window.
 */
export function usePageFocus(page: RefObject<HTMLElement | null>, onClose: () => void): void {
  // Read while the page is first rendered: in the same commit the window
  // makes inert the control that opened it, which would then lose the focus.
  const [opener] = useState(focused);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    page.current?.focus();
    const keyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      close.current();
    };
    window.addEventListener("keydown", keyDown);
    return () => {
      window.removeEventListener("keydown", keyDown);
      opener?.focus();
    };
  }, [page, opener]);
}
