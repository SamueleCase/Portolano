import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Stepper } from "./Stepper";

describe("Stepper", () => {
  it("marks the current step", () => {
    render(
      <Stepper
        steps={[
          { label: "File", state: "done" },
          { label: "Opzioni", state: "current" },
        ]}
      />,
    );

    const current = screen
      .getAllByRole("listitem")
      .find((item) => item.getAttribute("aria-current") === "step");
    expect(current).toHaveTextContent("Opzioni");
  });

  it("shows 01 to the eye but keeps 1 in the accessible name", () => {
    render(
      <Stepper
        variant="editor"
        onSelect={vi.fn()}
        steps={[
          { label: "Generale", state: "current" },
          { label: "Connessione", state: "upcoming" },
        ]}
      />,
    );

    expect(screen.getByRole("button", { name: "1 Generale" })).toBeInTheDocument();
    expect(screen.getByText("01")).toHaveAttribute("aria-hidden", "true");
  });
});
