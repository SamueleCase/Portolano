import { expect, test } from "./fixtures";

/**
 * The glass measurement of DEC-028.6 and DEC-051.8, run by `npm run
 * perf:glass` and not by the normal suite: the worst case of the restyle at
 * 1280×800 with DPR 2 (`GlassPerformance`), with the pointer moving over the
 * light of the card and the constellation all along. Times depend on the
 * machine and are only printed: an approximation of WKWebView, which the
 * frame probe measures in the real app. The test fails only if the
 * background draws more than 30 times per second or keeps drawing while the
 * page is hidden.
 */

declare global {
  interface Window {
    __draws: number;
  }
}

const SECONDS = 10;
const MAX_DRAWS_PER_SECOND = 30;
/**
 * Below this the background would not be animating at all: the threshold is
 * low enough for a busy machine, which delays frames, and far above zero.
 */
const MIN_DRAWS_PER_SECOND = 20;
/** The threshold of DEC-051.8: a frame longer than the 20 ms of 50 fps is long. */
const LONG_FRAME_MS = 20;

test.use({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });

function percentile(sorted: number[], share: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0;
}

test("the glass background stays within 30 drawings per second and stops when hidden", async ({
  page,
}) => {
  test.setTimeout(120_000);
  // Every drawing of the constellation starts by clearing the canvas.
  await page.addInitScript(() => {
    window.__draws = 0;
    const prototype = CanvasRenderingContext2D.prototype;
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called below with its own receiver
    const clear = prototype.clearRect;
    prototype.clearRect = function (this: CanvasRenderingContext2D, ...area) {
      window.__draws += 1;
      clear.apply(this, area);
    };
  });
  await page.goto("/?gallery=glass");
  await page.waitForFunction(() => window.__draws > 0);
  await page.mouse.move(640, 400);

  const sampling = page.evaluate(async (seconds) => {
    const frames: number[] = [];
    const drawsBefore = window.__draws;
    const start = performance.now();
    await new Promise<void>((done) => {
      let last = start;
      const frame = (now: number) => {
        frames.push(now - last);
        last = now;
        if (now - start < seconds * 1000) requestAnimationFrame(frame);
        else done();
      };
      requestAnimationFrame(frame);
    });
    const elapsed = (performance.now() - start) / 1000;
    return { frames, draws: window.__draws - drawsBefore, elapsed, focused: document.hasFocus() };
  }, SECONDS);
  // The pointer sweeps the window, over the menu, the map and the card,
  // until the sample ends: magnet, light and the link of the sky follow it.
  let sampled = false;
  const done = () => {
    sampled = true;
  };
  sampling.then(done, done);
  for (let step = 0; !sampled; step++) {
    const x = 100 + ((step * 23) % 1080);
    const y = 120 + ((step * 17) % 600);
    await page.mouse.move(x, y, { steps: 2 });
  }
  const sample = await sampling;

  const sorted = [...sample.frames].sort((a, b) => a - b);
  const drawsPerSecond = sample.draws / sample.elapsed;
  const longFrames = sample.frames.filter((frame) => frame > LONG_FRAME_MS).length;
  console.log(
    [
      `glass-performance: ${sample.frames.length} frame in ${sample.elapsed.toFixed(1)} s, ${(sample.frames.length / sample.elapsed).toFixed(1)} fps medi`,
      `frame p50 ${percentile(sorted, 0.5).toFixed(1)} ms, p95 ${percentile(sorted, 0.95).toFixed(1)} ms, p99 ${percentile(sorted, 0.99).toFixed(1)} ms, max ${(sorted.at(-1) ?? 0).toFixed(1)} ms`,
      `frame oltre ${LONG_FRAME_MS} ms: ${longFrames} (${((100 * longFrames) / Math.max(1, sample.frames.length)).toFixed(1)}%)`,
      `disegni ${sample.draws} (${drawsPerSecond.toFixed(1)}/s), finestra a fuoco: ${String(sample.focused)}`,
    ].join("\n"),
  );
  // Without focus or an animation there would be nothing measured.
  expect(sample.focused, "la finestra della misura deve avere il fuoco").toBe(true);
  expect(drawsPerSecond, "lo sfondo deve animarsi durante la misura").toBeGreaterThanOrEqual(
    MIN_DRAWS_PER_SECOND,
  );
  expect(drawsPerSecond).toBeLessThanOrEqual(MAX_DRAWS_PER_SECOND);

  // A hidden page: the visibility the WebView reports when the window is hidden.
  const hiddenDraws = await page.evaluate(async () => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    const before = window.__draws;
    await new Promise((done) => setTimeout(done, 2000));
    return window.__draws - before;
  });
  console.log(`glass-performance: disegni con la pagina nascosta: ${hiddenDraws}`);
  expect(hiddenDraws).toBe(0);
});
