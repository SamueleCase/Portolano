import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOTION } from "../tokens";
import { motionLevel } from "./motionLevel";
import { ProgressCounter } from "./ProgressCounter";
import { TracedPath } from "./TracedPath";

const MARK = "M20 54V12h15a11 11 0 0 1 0 22H20";

function Loading({ value }: { value: number }) {
  return (
    <>
      <ProgressCounter value={value} data-testid="counter" />
      <svg>
        <TracedPath d={MARK} value={value} data-testid="mark" />
      </svg>
    </>
  );
}

function advance(milliseconds: number): void {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
  motionLevel.force(undefined);
});

describe("the loading counter", () => {
  it("shows the value it is given, in three figures", () => {
    const { getByTestId } = render(<Loading value={0} />);

    expect(getByTestId("counter")).toHaveTextContent("000%");
  });

  it("glides to a new value and stops on it", () => {
    const { getByTestId, rerender } = render(<Loading value={0} />);

    rerender(<Loading value={67} />);
    advance(MOTION.countMs / 4);
    const halfway = Number.parseInt(getByTestId("counter").textContent, 10);
    advance(MOTION.countMs);

    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(67);
    expect(getByTestId("counter")).toHaveTextContent("067%");
  });

  it("draws the mark in step with the figures", () => {
    const { getByTestId, rerender } = render(<Loading value={0} />);

    rerender(<Loading value={100} />);
    advance(MOTION.countMs / 3);
    const shown = Number.parseInt(getByTestId("counter").textContent, 10);
    const drawn = 1 - Number(getByTestId("mark").style.strokeDashoffset);

    expect(drawn * 100).toBeCloseTo(shown, -0.5);
  });

  it("jumps to the new value with «Fermo»", () => {
    motionLevel.force("reduced");
    const { getByTestId, rerender } = render(<Loading value={0} />);

    rerender(<Loading value={67} />);

    expect(getByTestId("counter")).toHaveTextContent("067%");
    expect(getByTestId("mark").style.strokeDashoffset).toBe("0.33");
  });
});
