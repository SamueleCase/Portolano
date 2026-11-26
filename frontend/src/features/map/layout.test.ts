import { describe, expect, it } from "vitest";

import type { TreeNode_Serialize } from "../../bindings";
import { indexTree, type TreeIndex } from "../tree/treeModel";
import { type Rect, rectHitsCircle, rectsOverlap } from "./geometry";
import { layoutMap } from "./layout";
import type { MapLayout } from "./layoutTypes";
import { NO_LINKS } from "./mapLinks";
import { documentIndex, sceneOf } from "./mapTesting";
import { coverOf } from "./placeLabels";
import { buildScene } from "./scene";

/** The boxes of the column: the narrowest window with the map, the e2e window, a large one. */
const BOXES = [
  [442, 456],
  [646, 696],
  [1286, 976],
] as const;

/** A name of 3 to 22 letters, the same for the same `seed`. */
function nameFor(seed: number): string {
  const length = 3 + ((seed * 7919) % 20);
  return Array.from({ length }, (_, position) =>
    String.fromCharCode(97 + ((seed * 31 + position * 17) % 26)),
  ).join("");
}

let ids = 0;

function host(seed: number): TreeNode_Serialize {
  ids += 1;
  return {
    id: `n${ids}`,
    name: nameFor(seed),
    kind: "connection",
    protocol: seed % 3 === 0 ? "rdp" : "ssh",
    summary: `${nameFor(seed)}.example.com`,
    color: null,
    icon: null,
    favorite: false,
    tags: [],
    secrets: "none",
    descendants: 0,
    sourceId: null,
    children: [],
  };
}

function folder(name: string, children: TreeNode_Serialize[]): TreeNode_Serialize {
  return {
    ...host(0),
    name,
    kind: "folder",
    protocol: null,
    children,
    descendants: children.length,
  };
}

/**
 * The documents of `count` elements: a flat folder, the same folder among
 * as many siblings, and a folder with subfolders of 8 each.
 */
function documents(count: number): TreeIndex[] {
  const hosts = (offset: number, many: number) =>
    Array.from({ length: many }, (_, position) => host(offset + position));
  const systems = Array.from({ length: Math.ceil(count / 8) }, (_, position) =>
    folder(nameFor(position + 100), hosts(position * 8, Math.min(8, count - position * 8))),
  );
  return [
    indexTree({ name: "piatto", nodes: [folder("Piatta", hosts(0, count))] }),
    indexTree({
      name: "fratelli",
      nodes: [folder("Su", [folder("Qui", hosts(0, Math.min(count, 16))), ...hosts(500, count)])],
    }),
    indexTree({ name: "sistemi", nodes: [folder("Sistemi", systems)] }),
  ];
}

/** Every layout of `index`, with each of a few of its nodes selected. */
function layoutsOf(index: TreeIndex): MapLayout[] {
  const all = [...index.entries.keys()];
  const chosen = [all.at(-1), all[2], all[Math.floor(all.length / 2)]];
  return chosen.flatMap((selectedId) => {
    const scene = buildScene({
      index,
      selectedId: selectedId ?? null,
      links: NO_LINKS,
      found: null,
      documentName: "prova.json",
    });
    return BOXES.map(([width, height]) => layoutMap(scene, width, height, "40 elementi"));
  });
}

/** The pairs of overlapping things in `layout`, written out. */
function overlaps(layout: MapLayout): string[] {
  const labelled = layout.nodes.filter((node) => node.label !== null);
  const fixed: Rect[] = [layout.centre.text, ...(layout.legend ? [layout.legend] : [])];
  const found: string[] = [];
  labelled.forEach((node, position) => {
    const box = node.label?.box as Rect;
    labelled.slice(position + 1).forEach((other) => {
      if (other.label && rectsOverlap(box, other.label.box)) {
        found.push(`${node.node.name} × ${other.node.name}`);
      }
    });
    if (fixed.some((rect) => rectsOverlap(box, rect))) found.push(`${node.node.name} × testo`);
    if (node.selected) return;
    layout.nodes.forEach((other) => {
      if (other !== node && rectHitsCircle(box, coverOf(other))) {
        found.push(`${node.node.name} × nodo ${other.node.name}`);
      }
    });
    if (box.x < 0 || box.y < 0 || box.x + box.width > layout.width)
      found.push(`${node.node.name} fuori`);
  });
  return found;
}

describe("the layout of the map", () => {
  it("lays labels over no other label, text or node with 1 to 60 elements", () => {
    let labels = 0;
    for (let count = 1; count <= 60; count++) {
      for (const index of documents(count)) {
        for (const layout of layoutsOf(index)) {
          expect(overlaps(layout), `${count} elementi`).toEqual([]);
          labels += layout.nodes.filter((node) => node.label !== null).length;
        }
      }
    }
    // The property holds on labels shown, not on a map without names.
    expect(labels).toBeGreaterThan(5000);
  });

  it("always names the selected node", () => {
    for (let count = 1; count <= 16; count++) {
      for (const layout of layoutsOf(documents(count)[0] as TreeIndex)) {
        const selected = layout.nodes.find((node) => node.selected);
        expect(selected?.label, `${count} elementi`).not.toBeNull();
      }
    }
  });

  it("is the same map for the same scene in the same box", async () => {
    const index = await documentIndex();
    const scene = await sceneOf(index, "web01");

    expect(layoutMap(scene, 646, 696, "4 elementi")).toEqual(
      layoutMap(scene, 646, 696, "4 elementi"),
    );
  });

  it("keeps the nodes of a folder in their places whichever is selected", async () => {
    const index = await documentIndex();
    const places = async (name: string) =>
      layoutMap(await sceneOf(index, name), 646, 696, "4 elementi")
        .nodes.filter((node) => ["web01", "dc01", "kiosk", "db01"].includes(node.node.name))
        .map((node) => [node.node.name, Math.round(node.x), Math.round(node.y)]);

    expect(await places("dc01")).toEqual(await places("web01"));
  });

  it("scales the tables on the box of the column", async () => {
    const index = await documentIndex();
    const scene = await sceneOf(index, "web01");

    const table = layoutMap(scene, 572, 650, "4 elementi");
    const wider = layoutMap(scene, 1144, 1300, "4 elementi");

    expect(table.scale).toBe(1);
    expect(table.centre).toMatchObject({ x: 286, y: 315, r: 50 });
    expect(wider.scale).toBe(2);
    expect(table.orbits.map((orbit) => orbit.r)).toEqual([220, 125]);
  });

  it("puts the selected node of 2a where the table has it", async () => {
    const index = await documentIndex();

    const layout = layoutMap(await sceneOf(index, "web01"), 572, 650, "4 elementi");

    const web01 = layout.nodes.find((node) => node.node.name === "web01");
    // 2a: (382, 235), r 19, a halo of r 30.
    expect(web01).toMatchObject({ r: 19, halo: 30, selected: true });
    expect([Math.round(web01?.x ?? 0), Math.round(web01?.y ?? 0)]).toEqual([382, 235]);
  });

  it("opens the system of the selected node larger than the others (3b)", async () => {
    const index = await documentIndex("large");

    const layout = layoutMap(await sceneOf(index, "web01"), 632, 652, "45 elementi");

    expect(layout.systems.map((system) => [system.system.name, Math.round(system.r * 2)])).toEqual([
      ["Web", 184],
      ["Database", 83],
      ["Windows", 98],
      ["Rete", 78],
      ["App", 93],
    ]);
  });

  it("draws no node of a flat folder over 16 elements", async () => {
    const index = await documentIndex("large");

    const layout = layoutMap(await sceneOf(index, "Archivio"), 646, 696, "20 elementi");

    expect(layout.nodes).toEqual([]);
  });
});
