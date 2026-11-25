import { motionLevel, type MotionLevelStore } from "../motion/motionLevel";
import { pointer, type PointerTracker } from "../motion/pointer";
import type { AnimatorEnvironment } from "./animator";

/**
 * The animator's view of a real window: its visibility and focus, the level
 * of motion of the window and its pointer, which it tracks while the animator
 * listens.
 */
export function windowEnvironment(
  target: Window,
  level: MotionLevelStore = motionLevel,
  tracker: PointerTracker = pointer,
): AnimatorEnvironment {
  return {
    now: () => target.performance.now(),
    requestFrame: (callback) => target.requestAnimationFrame(callback),
    cancelFrame: (handle) => {
      target.cancelAnimationFrame(handle);
    },
    isHidden: () => target.document.hidden,
    hasFocus: () => target.document.hasFocus(),
    motionLevel: () => level.current(),
    pointer: () => tracker.position(),
    subscribe(onChange) {
      target.document.addEventListener("visibilitychange", onChange);
      target.addEventListener("focus", onChange);
      target.addEventListener("blur", onChange);
      const stopLevel = level.subscribe(onChange);
      const stopTracking = tracker.track();
      return () => {
        target.document.removeEventListener("visibilitychange", onChange);
        target.removeEventListener("focus", onChange);
        target.removeEventListener("blur", onChange);
        stopLevel();
        stopTracking();
      };
    },
  };
}
