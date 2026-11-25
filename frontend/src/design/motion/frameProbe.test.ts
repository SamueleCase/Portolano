import { describe, expect, it } from "vitest";

import { createFrameCounter, formatStats, startFrameProbe } from "./frameProbe";

describe("the frame counter", () => {
  it("counts the frames per second of the last second", () => {
    const counter = createFrameCounter();

    for (let at = 20; at <= 2000; at += 20) counter.add(at, 20);

    expect(counter.stats().fps).toBeCloseTo(50, 5);
  });

  it("counts the frames longer than the 20 ms of 50 fps", () => {
    const counter = createFrameCounter();

    [16, 21, 18, 40].reduce((at, length) => {
      counter.add(at + length, length);
      return at + length;
    }, 0);

    expect(counter.stats()).toMatchObject({ longFrames: 2, frames: 4, worstMs: 40 });
  });

  it("does not count a pause of the WebView as a frame", () => {
    const counter = createFrameCounter();

    counter.add(5000, 5000);

    expect(counter.stats().frames).toBe(0);
  });

  it("writes one line of figures", () => {
    expect(
      formatStats({ fps: 58.4, averageFps: 57.26, longFrames: 3, frames: 1200, worstMs: 41.2 }),
    ).toBe("58 fps · ⌀ 57.3 · >20 ms: 3/1200 · max 41 ms");
  });
});

describe("startFrameProbe", () => {
  it("shows itself in the window, hidden from assistive technologies, until stopped", () => {
    const stop = startFrameProbe(document);
    const badge = document.querySelector("output");

    expect(badge).toHaveAttribute("aria-hidden", "true");
    stop();
    expect(document.querySelector("output")).toBeNull();
  });
});
