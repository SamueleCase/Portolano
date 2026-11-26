import { afterEach, describe, expect, it, vi } from "vitest";

import { createPointerTracker } from "./pointer";

function move(x: number, y: number): void {
  window.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y }));
}

function nextFrame(): Promise<void> {
  return new Promise((done) => {
    requestAnimationFrame(() => {
      done();
    });
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the pointer tracker", () => {
  it("keeps one passive listener on the window for all its users", () => {
    const add = vi.spyOn(window, "addEventListener");
    const tracker = createPointerTracker(window);

    const stops = [tracker.track(), tracker.subscribe(() => undefined), tracker.track()];

    const moves = add.mock.calls.filter(([type]) => type === "pointermove");
    expect(moves).toHaveLength(1);
    expect(moves[0]?.[2]).toEqual({ passive: true });
    stops.forEach((stop) => {
      stop();
    });
  });

  it("removes its listener when nobody tracks", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const tracker = createPointerTracker(window);
    const stopTracking = tracker.track();
    const unsubscribe = tracker.subscribe(() => undefined);

    stopTracking();
    unsubscribe();

    expect(remove.mock.calls.filter(([type]) => type === "pointermove")).toHaveLength(1);
  });

  it("knows the last position of the pointer", () => {
    const tracker = createPointerTracker(window);
    const stop = tracker.track();

    move(10, 20);
    move(30, 40);

    expect(tracker.position()).toEqual({ x: 30, y: 40 });
    stop();
  });

  it("forgets the position when the pointer leaves the window", () => {
    const tracker = createPointerTracker(window);
    const stop = tracker.track();
    move(10, 20);

    document.documentElement.dispatchEvent(new PointerEvent("pointerleave"));

    expect(tracker.position()).toBeUndefined();
    stop();
  });

  it("tells its subscribers once per frame, however many moves", async () => {
    const tracker = createPointerTracker(window);
    const listener = vi.fn();
    const unsubscribe = tracker.subscribe(listener);

    move(1, 1);
    move(2, 2);
    move(3, 3);
    await nextFrame();

    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledWith({ x: 3, y: 3 });
    unsubscribe();
  });
});
