import { render, screen } from "@testing-library/react";
import type { RefObject } from "react";
import { describe, expect, it } from "vitest";

import { useFirstEntrance } from "./firstEntrance";

function Card({ seenRef }: { seenRef: RefObject<boolean> }) {
  const { ref, motion } = useFirstEntrance<HTMLElement>(seenRef, 3);
  return <section ref={ref} aria-label="scheda" {...motion} />;
}

function card(): HTMLElement {
  return screen.getByRole("region", { name: "scheda" });
}

describe("the first entrance", () => {
  it("comes in the first time an element appears", () => {
    render(<Card seenRef={{ current: false }} />);

    expect(card().style.animationName).toBe("");
  });

  it("is in place at once when the element comes back", () => {
    const seenRef = { current: false };
    render(<Card seenRef={seenRef} />).unmount();

    render(<Card seenRef={seenRef} />);

    expect(card().style.animationName).toBe("none");
  });

  it("keeps its entrance while it stays", () => {
    const seenRef = { current: false };
    const { rerender } = render(<Card seenRef={seenRef} />);

    rerender(<Card seenRef={seenRef} />);

    expect(card().style.animationName).toBe("");
  });
});
