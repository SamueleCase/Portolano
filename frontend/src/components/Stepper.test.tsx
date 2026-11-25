import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Stepper } from "./Stepper";

describe("Stepper", () => {
  it("numbers the steps as the tables and marks the current one", () => {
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
    expect(current).toHaveTextContent("02 Opzioni");
  });
});
