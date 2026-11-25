import { useLayoutEffect, useRef } from "react";

import { MOTION } from "../tokens";
import { easeOut } from "./easing";
import { motionLevel, type MotionLevelStore } from "./motionLevel";

/**
 * Shows `target` through `write`, outside React: at once the first time and
 * with «Fermo», otherwise gliding from the value shown to the new one in
 * `MOTION.countMs` on the common curve, one write per frame. Two users with
 * the same target glide in step: they start in the same commit.
 */
export function useFollowedValue(
  target: number,
  write: (value: number) => void,
  level: MotionLevelStore = motionLevel,
): void {
  const shown = useRef<number | undefined>(undefined);
  const writeRef = useRef(write);
  useLayoutEffect(() => {
    writeRef.current = write;
  });

  useLayoutEffect(() => {
    const from = shown.current;
    const show = (value: number) => {
      shown.current = value;
      writeRef.current(value);
    };
    if (from === undefined || from === target || level.current() === "reduced") {
      show(target);
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / MOTION.countMs);
      show(from + (target - from) * easeOut(progress));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [target, level]);
}
