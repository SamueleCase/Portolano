import { describe, expect, it } from "vitest";

import { layoutAt } from "./windowLayout";

describe("the layout of the window (DEC-051.9)", () => {
  it.each([
    [1280, "wide"],
    [1180, "wide"],
    [1179, "narrow"],
    [1040, "narrow"],
    [1039, "single"],
    [900, "single"],
  ])("lays a window %i px wide out as %s", (width, layout) => {
    expect(layoutAt(width)).toBe(layout);
  });
});
