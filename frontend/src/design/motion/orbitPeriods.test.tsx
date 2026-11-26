import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { reducedMotionTokens, tokens } from "../tokens";
import { FadingLine } from "./FadingLine";
import { Orbit } from "./Orbit";

describe("the orbits and the dashed lines of the map", () => {
  it("turn the inner orbit in 70 s and the ring of a node in 14 s", () => {
    expect(tokens["--duration-orbit-inner"]).toBe("70s");
    expect(tokens["--duration-orbit-ring"]).toBe("14s");
  });

  it("give an orbit the class of its period", () => {
    const { container } = render(
      <svg>
        <Orbit cx={10} cy={10} period="ring">
          <circle r={4} />
        </Orbit>
      </svg>,
    );

    expect(container.querySelector("g")?.getAttribute("class")).toMatch(/ring/);
  });

  it("fade a dashed line in after its own delay, at most 1500 ms", () => {
    const { container } = render(
      <svg>
        <FadingLine d="M0 0L10 10" delay={4000} />
      </svg>,
    );

    const path = container.querySelector("path");
    expect(path?.getAttribute("class")).toMatch(/fade/);
    expect(path?.style.getPropertyValue("--draw-delay")).toBe("1500ms");
  });

  it("show a dashed line at once with «Fermo»", () => {
    expect(tokens["--duration-fade-line"]).toBe("600ms");
    expect(reducedMotionTokens["--duration-fade-line"]).toBe("0ms");
  });
});
