import styles from "./frameProbe.module.css";

/**
 * The threshold of DEC-051.8: 50 frames per second. A frame longer than its
 * 20 ms is a long frame.
 */
const TARGET_FPS = 50;
const LONG_FRAME_MS = 1000 / TARGET_FPS;
const REFRESH_MS = 500;
/** A gap this long is a pause of the WebView (hidden window), not a slow frame. */
const PAUSE_MS = 1000;

/** What the probe has counted. */
export interface FrameStats {
  /** Frames per second over the last second. */
  fps: number;
  /** Frames per second since the start. */
  averageFps: number;
  /** Frames longer than 20 ms since the start, and all the frames. */
  longFrames: number;
  frames: number;
  /** The longest frame since the start, in ms. */
  worstMs: number;
}

/** Counts the intervals between frames, in ms. */
export function createFrameCounter() {
  const recent: Array<{ at: number; length: number }> = [];
  let frames = 0;
  let longFrames = 0;
  let worstMs = 0;
  let measuredMs = 0;
  return {
    add(at: number, length: number): void {
      if (length <= 0 || length >= PAUSE_MS) return;
      frames += 1;
      measuredMs += length;
      if (length > LONG_FRAME_MS) longFrames += 1;
      worstMs = Math.max(worstMs, length);
      recent.push({ at, length });
      while (recent.length > 0 && (recent[0]?.at ?? at) <= at - 1000) recent.shift();
    },
    stats(): FrameStats {
      const recentMs = recent.reduce((sum, frame) => sum + frame.length, 0);
      return {
        fps: recentMs > 0 ? (recent.length * 1000) / recentMs : 0,
        averageFps: measuredMs > 0 ? (frames * 1000) / measuredMs : 0,
        longFrames,
        frames,
        worstMs,
      };
    },
  };
}

/** One line, without words: the probe is for development and is not translated. */
export function formatStats(stats: FrameStats): string {
  return [
    `${stats.fps.toFixed(0)} fps`,
    `⌀ ${stats.averageFps.toFixed(1)}`,
    `>${LONG_FRAME_MS.toFixed(0)} ms: ${String(stats.longFrames)}/${String(stats.frames)}`,
    `max ${stats.worstMs.toFixed(0)} ms`,
  ].join(" · ");
}

/**
 * The frame probe of DEC-051.8, only in development (`VITE_PORTOLANO_FPS=1`,
 * see `useAppearance`): frames per second and long frames, in a corner of
 * the window, outside React. It keeps the WebView producing frames, so it
 * measures the window as it would look if something always moved.
 */
export function startFrameProbe(document: Document): () => void {
  const window = document.defaultView;
  if (!window) return () => undefined;
  const badge = document.createElement("output");
  badge.className = styles.probe ?? "";
  badge.setAttribute("aria-hidden", "true");
  document.body.append(badge);
  const counter = createFrameCounter();
  let last: number | undefined;
  let shownAt = 0;
  let frame = 0;
  const tick = (now: number) => {
    if (last !== undefined) counter.add(now, now - last);
    last = now;
    if (now - shownAt >= REFRESH_MS) {
      shownAt = now;
      badge.textContent = formatStats(counter.stats());
    }
    frame = window.requestAnimationFrame(tick);
  };
  frame = window.requestAnimationFrame(tick);
  return () => {
    window.cancelAnimationFrame(frame);
    badge.remove();
  };
}
