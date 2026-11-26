import { MOTION } from "../tokens";

/**
 * The CSS `cubic-bezier(x1, y1, x2, y2)` as a function of the time (0–1), for
 * what JavaScript animates frame by frame: the same curve as the stylesheets.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const curve = (a: number, b: number, t: number) =>
    3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
  const slope = (a: number, b: number, t: number) =>
    3 * a * (1 - t) * (1 - t) + 6 * (b - a) * (1 - t) * t + 3 * (1 - b) * t * t;
  return (time: number): number => {
    if (time <= 0) return 0;
    if (time >= 1) return 1;
    // Newton's method on x(t) = time, then y(t); bisection where the slope is flat.
    let t = time;
    for (let step = 0; step < 8; step++) {
      const error = curve(x1, x2, t) - time;
      if (Math.abs(error) < 1e-6) return curve(y1, y2, t);
      const derivative = slope(x1, x2, t);
      if (Math.abs(derivative) < 1e-6) break;
      t -= error / derivative;
    }
    let low = 0;
    let high = 1;
    t = time;
    for (let step = 0; step < 30; step++) {
      if (curve(x1, x2, t) < time) low = t;
      else high = t;
      t = (low + high) / 2;
    }
    return curve(y1, y2, t);
  };
}

/** The common curve of the restyle, `cubic-bezier(.2,.8,.2,1)`. */
export const easeOut = cubicBezier(...MOTION.ease);
