import { act, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { GlassPanel } from "../../components/GlassPanel";
import { BackgroundCanvas } from "../background/BackgroundCanvas";

/**
 * A 2D context that accepts every call and draws nothing (jsdom has no
 * canvas), counting the drawings: each one starts by clearing the canvas.
 */
function silentContext() {
  const drawings = { count: 0 };
  const context = new Proxy(
    {},
    {
      get: (_target, name) => () => {
        if (name === "clearRect") drawings.count += 1;
      },
      set: () => true,
    },
  );
  // Only the calls of the constellation reach it.
  return { context: context as CanvasRenderingContext2D, drawings };
}

/**
 * Animation frames stamped on `performance.now()`, as in a browser: jsdom
 * stamps them from another origin, and the 30 fps limit of the sky would
 * skip them all.
 */
function browserFrames(): void {
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) =>
    window.setTimeout(() => {
      callback(performance.now());
    }, 16),
  );
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((handle) => {
    window.clearTimeout(handle);
  });
}

function place(element: HTMLElement, left: number, top: number, width: number, height: number) {
  element.getBoundingClientRect = () => DOMRect.fromRect({ x: left, y: top, width, height });
}

function move(x: number, y: number): void {
  window.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y }));
}

async function frames(count: number): Promise<void> {
  for (let frame = 0; frame < count; frame++) {
    await act(
      () =>
        new Promise<void>((done) => {
          requestAnimationFrame(() => {
            done();
          });
        }),
    );
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the pointer", () => {
  it("moves magnet, lights and constellation without any render of React", async () => {
    browserFrames();
    const canvas = silentContext();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(canvas.context);
    const onRender = vi.fn();
    render(
      <Profiler id="window" onRender={onRender}>
        <BackgroundCanvas seed={1} />
        <GlassPanel variant="menu" spotlight data-testid="menu">
          menu
        </GlassPanel>
        <Card spotlight data-testid="card">
          <Button variant="primary" magnetic>
            Connetti
          </Button>
        </Card>
      </Profiler>,
    );
    const button = screen.getByRole("button", { name: "Connetti" });
    place(button, 100, 100, 100, 40);
    place(screen.getByTestId("card"), 50, 50, 300, 200);
    place(screen.getByTestId("menu"), 400, 50, 200, 400);
    const rendersAtMount = onRender.mock.calls.length;
    const drawingsAtMount = canvas.drawings.count;

    for (let step = 0; step < 20; step++) {
      move(150 + step, 120);
      await frames(1);
    }
    move(450, 100);
    await frames(2);

    expect(onRender).toHaveBeenCalledTimes(rendersAtMount);
    // The pointer did reach them: the sky kept drawing, the magnet released
    // the button as the pointer left, the light of the menu is on.
    expect(canvas.drawings.count).toBeGreaterThan(drawingsAtMount);
    expect(button.style.translate).toBe("");
    expect(screen.getByTestId("menu").style.getPropertyValue("--spot-x")).toBe("50px");
  });

  it("pulls a magnetic button outside React", async () => {
    render(
      <Button variant="primary" magnetic>
        Salva
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Salva" });
    place(button, 100, 100, 100, 40);

    move(160, 130);
    await frames(1);

    expect(button.style.translate).toBe("1.6px 2.8px");
  });

  it("leaves a button without the magnet where it is", async () => {
    render(<Button variant="primary">Salva</Button>);
    const button = screen.getByRole("button", { name: "Salva" });
    place(button, 100, 100, 100, 40);

    move(160, 130);
    await frames(1);

    expect(button.style.translate).toBe("");
  });

  it("keeps the ref of a magnetic button", () => {
    const ref = vi.fn();

    render(
      <Button magnetic ref={ref}>
        Salva
      </Button>,
    );

    expect(ref).toHaveBeenCalledWith(screen.getByRole("button", { name: "Salva" }));
  });

  it("lights a card under the cursor", async () => {
    render(
      <Card spotlight data-testid="card">
        web01
      </Card>,
    );
    const card = screen.getByTestId("card");
    place(card, 50, 20, 300, 200);

    move(80, 60);
    await frames(1);

    expect(card.style.getPropertyValue("--spot-x")).toBe("30px");
  });
});
