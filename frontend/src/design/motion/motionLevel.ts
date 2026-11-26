import { useSyncExternalStore } from "react";

import { applyMotionLevel, type MotionLevel } from "../appearance";

/** The part of a `MediaQueryList` the level listens to. */
export interface SystemMotionQuery {
  readonly matches: boolean;
  addEventListener(type: "change", listener: () => void): void;
  removeEventListener(type: "change", listener: () => void): void;
}

/**
 * The level of motion of the window (DEC-051.11), outside React: «Fermo»
 * when the "Riduci movimento" preference is on or the system asks for
 * reduced motion, «Scenografico» otherwise. The primitives read it at each
 * frame; React reads it with `useMotionLevel`.
 */
export interface MotionLevelStore {
  // Properties, not methods: React gets `current` and `subscribe` unbound.
  current: () => MotionLevel;
  subscribe: (listener: () => void) => () => void;
  /** The "Riduci movimento" preference. */
  setPreference: (reduceMotion: boolean) => void;
  /**
   * Only for the gallery: a level that wins over preference and system, to
   * show both on any machine; `undefined` gives them back.
   */
  force: (level: MotionLevel | undefined) => void;
}

/** A level that follows `system`, the `prefers-reduced-motion` query. */
export function createMotionLevel(system: SystemMotionQuery | undefined): MotionLevelStore {
  let preference = false;
  let forced: MotionLevel | undefined;
  const listeners = new Set<() => void>();
  const notify = () => {
    listeners.forEach((listener) => {
      listener();
    });
  };
  const current = (): MotionLevel =>
    forced ?? (preference || system?.matches === true ? "reduced" : "full");

  return {
    current,
    subscribe(listener) {
      if (listeners.size === 0) system?.addEventListener("change", notify);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) system?.removeEventListener("change", notify);
      };
    },
    setPreference(reduceMotion) {
      if (reduceMotion === preference) return;
      preference = reduceMotion;
      notify();
    },
    force(level) {
      if (level === forced) return;
      forced = level;
      notify();
    },
  };
}

function systemQuery(): SystemMotionQuery | undefined {
  // jsdom and some test environments have no `matchMedia`.
  return typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : undefined;
}

/** Whether the system asks for reduced motion now. */
export function systemPrefersReducedMotion(): boolean {
  return systemQuery()?.matches ?? false;
}

/** The level of motion of the window. */
export const motionLevel = createMotionLevel(systemQuery());

/** The level of motion, for the components that render differently with it. */
export function useMotionLevel(store: MotionLevelStore = motionLevel): MotionLevel {
  return useSyncExternalStore(store.subscribe, store.current);
}

/**
 * Writes the level on `root` (`data-motion`) now and whenever it changes,
 * until the returned function is called.
 */
export function bindMotionLevel(
  root: HTMLElement,
  store: MotionLevelStore = motionLevel,
): () => void {
  const apply = () => {
    applyMotionLevel(root, store.current());
  };
  apply();
  return store.subscribe(apply);
}
