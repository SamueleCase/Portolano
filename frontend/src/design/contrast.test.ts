import { describe, expect, it } from "vitest";

import { composite, contrastRatio, parseColor } from "./contrast";
import { contrastMinimum, contrastPairs, knownContrastDefects } from "./contrastPairs";
import { type TokenName, tokens } from "./tokens";

function ratioOf(foreground: readonly TokenName[], surface: readonly TokenName[]): number {
  const values = (names: readonly TokenName[]) => names.map((name) => tokens[name]);
  const background = composite(values(surface));
  const front = composite([...values(surface), ...values(foreground)]);
  return contrastRatio(front, background);
}

describe("contrast", () => {
  it("computes the WCAG ratio of black on white", () => {
    expect(contrastRatio(parseColor("#000000"), parseColor("#FFFFFF"))).toBeCloseTo(21, 5);
  });

  it("blends translucent layers over the opaque bottom", () => {
    expect(composite(["#000000", "rgba(255,255,255,.5)"])).toEqual({
      red: 127.5,
      green: 127.5,
      blue: 127.5,
      alpha: 1,
    });
  });

  it("reproduces the ratio of the switched-off toggle measured in DEC-051.15", () => {
    expect(ratioOf(["--color-toggle-track-off"], ["--color-surface"])).toBeCloseTo(3.5, 1);
  });

  it.each(contrastPairs.map((pair) => [pair.usage, pair] as const))(
    "%s reaches the WCAG minimum",
    (_usage, pair) => {
      expect(ratioOf(pair.foreground, pair.surface)).toBeGreaterThanOrEqual(
        contrastMinimum[pair.kind],
      );
    },
  );

  // The known defects are expected to stay under the minimum until their
  // phase fixes the component: `fails` makes this test red the day one of
  // them reaches it, so that it moves among the pairs instead of hiding here.
  it.fails.each(knownContrastDefects.map((pair) => [pair.usage, pair.fixedBy, pair] as const))(
    "%s is under the WCAG minimum until %s",
    (_usage, _fixedBy, pair) => {
      expect(ratioOf(pair.foreground, pair.surface)).toBeGreaterThanOrEqual(
        contrastMinimum[pair.kind],
      );
    },
  );
});
