import { describe, expect, it } from "vitest";

import { cubicBezier, easeOut } from "./easing";
import { formatPercent } from "./progress";
import { drawnDash, drawnLine, entrance } from "./sequence";

describe("entrance", () => {
  it("passes the index of the element to its delay", () => {
    expect(entrance(3).style).toEqual({ "--entrance-index": "3" });
  });

  it("treats a negative index as the first", () => {
    expect(entrance(-2).style).toEqual({ "--entrance-index": "0" });
  });
});

describe("drawn lines", () => {
  it("add their own delay to the one of every line", () => {
    expect(drawnLine(300).style).toEqual({ "--draw-delay": "300ms" });
  });

  it("keep their own delay within 0–1500 ms", () => {
    expect([drawnDash(-50).style, drawnDash(4000).style]).toEqual([
      { "--draw-delay": "0ms" },
      { "--draw-delay": "1500ms" },
    ]);
  });
});

describe("the common curve", () => {
  it("starts at 0 and ends at 1", () => {
    expect([easeOut(0), easeOut(1)]).toEqual([0, 1]);
  });

  it("is ahead of a linear progress, as a curve that slows down", () => {
    expect(easeOut(0.25)).toBeGreaterThan(0.5);
  });

  it("is the identity for the linear Bézier", () => {
    expect(cubicBezier(0.25, 0.25, 0.75, 0.75)(0.3)).toBeCloseTo(0.3, 4);
  });
});

describe("formatPercent", () => {
  it("writes three tabular figures", () => {
    expect([0, 7.4, 67, 100].map(formatPercent)).toEqual(["000%", "007%", "067%", "100%"]);
  });

  it("keeps the value within 0–100", () => {
    expect([formatPercent(-3), formatPercent(140)]).toEqual(["000%", "100%"]);
  });
});
