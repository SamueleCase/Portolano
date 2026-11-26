import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { texts } from "../../i18n/it";
import { useWorkspace } from "../../state/workspace";
import { renderWithQueries } from "../../test/render";
import { idOf } from "../../test/fakeBackendFixtures";
import { documentIndex, nameOf, sceneOf } from "./mapTesting";
import { MapView } from "./MapView";
import { OrbitMap } from "./OrbitMap";

// jsdom has no layout: the map gets the box of its column in the e2e window.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ x: 0, y: 0, width: 646, height: 696 }),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  act(() => {
    useWorkspace.getState().documentSwitched();
  });
});

async function renderMap(selected: string, onSelect = vi.fn()) {
  const index = await documentIndex();
  const scene = await sceneOf(index, selected);
  render(
    <MapView
      scene={scene}
      nameOf={(id) => nameOf(index, id)}
      onSelect={onSelect}
      label={texts.tree.label}
    />,
  );
  return { onSelect, list: screen.getByRole("listbox", { name: texts.tree.label }) };
}

describe("the orbit map", () => {
  it("shows the nodes of the folder as options, the selected one selected", async () => {
    const { list } = await renderMap("web01");

    const names = within(list)
      .getAllByRole("option")
      .map((option) => option.getAttribute("aria-label"));
    expect(names).toEqual(
      expect.arrayContaining(["ACME", "web01", "dc01", "kiosk", "db01", "Admin ACME", "bastion"]),
    );
    expect(within(list).getByRole("option", { name: "web01" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("is one stop of Tab, on the selected node", async () => {
    const { list } = await renderMap("dc01");

    const stops = within(list)
      .getAllByRole("option")
      .filter((option) => option.tabIndex === 0);
    expect(stops.map((option) => option.getAttribute("aria-label"))).toEqual(["dc01"]);
  });

  it("moves among the nodes with the arrows and selects with Enter", async () => {
    const { list, onSelect } = await renderMap("web01");
    within(list).getByRole("option", { name: "web01" }).focus();

    await userEvent.keyboard("{ArrowRight}");
    const focused = document.activeElement?.getAttribute("aria-label") ?? "";
    await userEvent.keyboard("{Enter}");

    // The nodes of ACME from −40°, clockwise: after web01, dc01.
    expect(focused).toBe("dc01");
    expect(onSelect).toHaveBeenCalledWith(await idOf("dc01"));
  });

  it("selects a node with a click", async () => {
    const { list, onSelect } = await renderMap("web01");

    await userEvent.click(within(list).getByRole("option", { name: "kiosk" }));

    expect(onSelect).toHaveBeenCalledWith(await idOf("kiosk"));
  });

  it("writes at the centre what the search found (S8)", async () => {
    const index = await documentIndex();
    const scene = await sceneOf(index, "web01", new Set([await idOf("web01")]));

    render(<MapView scene={scene} nameOf={(id) => id} onSelect={vi.fn()} label="carta" />);

    expect(screen.getByText("1 risultato su 4")).toBeInTheDocument();
  });

  it("renders nothing of React while the pointer moves over it", async () => {
    const index = await documentIndex();
    const scene = await sceneOf(index, "web01");
    const onRender = vi.fn();
    render(
      <Profiler id="map" onRender={onRender}>
        <MapView scene={scene} nameOf={(id) => id} onSelect={vi.fn()} label="carta" />
      </Profiler>,
    );
    const renders = onRender.mock.calls.length;
    const list = screen.getByRole("listbox");

    for (let step = 0; step < 20; step++) {
      list.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: step * 10 }));
      window.dispatchEvent(new PointerEvent("pointermove", { clientX: step * 10, clientY: 40 }));
    }

    expect(onRender.mock.calls.length).toBe(renders);
  });
});

describe("the map of the window", () => {
  it("selects as the index does, opening the folders of the node", async () => {
    const index = await documentIndex();
    const web01 = await idOf("web01");
    act(() => {
      useWorkspace.getState().select(web01);
    });
    renderWithQueries(<OrbitMap index={index} backend="file" />);
    const region = screen.getByRole("region", { name: texts.tree.label });

    await userEvent.click(
      await within(region).findByRole("option", { name: /^bastion, Connessione SSH/ }),
    );

    const bastion = await idOf("bastion");
    expect(useWorkspace.getState().selectedId).toBe(bastion);
    expect(useWorkspace.getState().expanded).toContain(await idOf("Rete"));
  });

  it("follows the selection of the index", async () => {
    const index = await documentIndex();
    renderWithQueries(<OrbitMap index={index} backend="file" />);
    const kiosk = await idOf("kiosk");

    act(() => {
      useWorkspace.getState().select(kiosk);
    });

    await waitFor(() => {
      expect(screen.getByRole("option", { name: /^kiosk,/ })).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });
  });
});
