import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Logo, LogoMark } from "./Logo";

/** The radii of the four nodes of the mark in `container`. */
function radii(container: HTMLElement): string[] {
  return [...container.querySelectorAll("circle")].map((node) => node.getAttribute("r") ?? "");
}

describe("Logo", () => {
  it("is named Portolano without the wordmark", () => {
    render(<Logo wordmark={false} />);

    expect(screen.getByRole("img", { name: "Portolano" })).toBeInTheDocument();
  });

  it("shows the wordmark «Portolano» as text, the mark hidden beside it", () => {
    const { container } = render(<Logo />);

    expect(screen.getByText("Portolano")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws the small cut at both of its sizes, under 32 px", () => {
    const toolbar = render(<Logo />).container;
    const firstRun = render(<Logo size="first-run" />).container;

    expect(radii(toolbar)).toEqual(["8.5", "8.5", "8.5", "8.5"]);
    expect(radii(firstRun)).toEqual(["8.5", "8.5", "8.5", "8.5"]);
  });
});

describe("LogoMark", () => {
  it("draws the route of the P and its four nodes, normal cut by default", () => {
    const { container } = render(<LogoMark />);

    expect(container.querySelector("path")).toHaveAttribute(
      "d",
      "M20 54V12h15a11 11 0 0 1 0 22H20",
    );
    const nodes = [...container.querySelectorAll("circle")].map((node) => [
      node.getAttribute("cx"),
      node.getAttribute("cy"),
    ]);
    expect(nodes).toEqual([
      ["20", "54"],
      ["20", "12"],
      ["46", "23"],
      ["20", "34"],
    ]);
    expect(radii(container)).toEqual(["7", "7", "7", "7"]);
  });

  it("draws what it is given in place of the route, under the nodes", () => {
    const { container } = render(<LogoMark route={<line data-testid="route" />} />);

    expect(container.querySelector("svg")?.firstElementChild).toBe(screen.getByTestId("route"));
    expect(container.querySelector("path")).not.toBeInTheDocument();
  });
});
