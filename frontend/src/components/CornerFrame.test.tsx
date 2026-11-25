import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CornerFrame } from "./CornerFrame";

describe("CornerFrame", () => {
  it("draws two corners hidden from assistive technologies", () => {
    render(
      <section aria-label="Dettaglio">
        <CornerFrame tone="accent-2" />
      </section>,
    );
    const card = screen.getByRole("region", { name: "Dettaglio" });

    const frame = card.firstElementChild;
    expect(frame).toHaveAttribute("aria-hidden", "true");
    expect(frame?.children).toHaveLength(2);
    expect(card).toHaveTextContent("");
  });
});
