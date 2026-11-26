import {
  type FocusEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

/** The keys that move the focus among the nodes, by how many places. */
const STEPS: Readonly<Record<string, 1 | -1>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * The keyboard of the map (handoff, «Requisiti che le tavole non
 * mostrano»): one stop of Tab, the node focused last, else the selected
 * one, else the first; the arrows move among the nodes in the order of
 * `order`, Home and End to the ends; Enter and Space select. A node that
 * leaves the map with the focus (a folder that becomes the centre) leaves it
 * to the stop.
 */
export function useMapKeyboard(
  order: readonly string[],
  selectedId: string | null,
  onSelect: (id: string) => void,
) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  const inside = useRef(false);
  const stop =
    focusedId !== null && order.includes(focusedId)
      ? focusedId
      : selectedId !== null && order.includes(selectedId)
        ? selectedId
        : (order[0] ?? null);

  const register = useCallback(
    (id: string) => (element: HTMLElement | null) => {
      if (element) elements.current.set(id, element);
      else elements.current.delete(id);
    },
    [],
  );

  // The focus was on a node that is gone: it goes to the stop.
  useEffect(() => {
    if (!inside.current || document.activeElement !== document.body || stop === null) return;
    elements.current.get(stop)?.focus();
  });

  const onKeyDown = (event: KeyboardEvent) => {
    const current = stop === null ? -1 : order.indexOf(stop);
    let next: string | undefined;
    const step = STEPS[event.key];
    if (step !== undefined) {
      next = order[(current + step + order.length) % order.length];
    } else if (event.key === "Home") {
      next = order[0];
    } else if (event.key === "End") {
      next = order.at(-1);
    } else if ((event.key === "Enter" || event.key === " ") && stop !== null) {
      event.preventDefault();
      onSelect(stop);
      return;
    } else {
      return;
    }
    event.preventDefault();
    if (next === undefined) return;
    setFocusedId(next);
    elements.current.get(next)?.focus();
  };

  return {
    stop,
    register,
    onKeyDown,
    onFocus: (id: string) => {
      inside.current = true;
      setFocusedId(id);
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      const node = event.currentTarget;
      const next = event.relatedTarget;
      // A node removed while focused keeps the focus in the map; a move elsewhere takes it out.
      queueMicrotask(() => {
        if (node.isConnected) {
          inside.current = [...elements.current.values()].some((element) => element === next);
        }
      });
    },
  };
}
