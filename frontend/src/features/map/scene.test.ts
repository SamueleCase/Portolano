import { describe, expect, it } from "vitest";

import { idOf } from "../../test/fakeBackendFixtures";
import { indexTree } from "../tree/treeModel";
import { NO_LINKS } from "./mapLinks";
import { documentIndex, nameOf, namesOf, sceneOf } from "./mapTesting";
import { buildScene } from "./scene";
import type { MapScene, SceneLine } from "./sceneTypes";

/** The lines of `scene`, each as its kind and the names of its stops. */
function linesIn(scene: MapScene, name: (id: string) => string): string[] {
  return scene.lines.map(
    (line: SceneLine) =>
      `${line.kind}: ${line.stops.map((stop) => (stop.kind === "node" ? name(stop.id) : stop.kind)).join(" > ")}`,
  );
}

describe("the scene of the map", () => {
  it("puts a folder of nodes at the centre and its siblings and linked nodes around (2a)", async () => {
    const index = await documentIndex();

    const scene = await sceneOf(index, "web01");

    expect(scene.mode).toBe("simple");
    expect(scene.centre).toMatchObject({ name: "ACME", count: 4, unit: "elements" });
    expect(namesOf(scene.inner)).toEqual(["web01", "dc01", "kiosk", "db01"]);
    expect(namesOf(scene.outer)).toEqual(["Admin ACME", "ts01", "bastion"]);
    expect(linesIn(scene, (id) => nameOf(index, id))).toEqual([
      "route: you > bastion > web01",
      "credential: Admin ACME > web01",
      "card: web01 > card",
    ]);
    expect(scene.legend).toEqual(["route", "credential"]);
  });

  it("puts a selected folder at the centre, with the line of its own credential (S7)", async () => {
    const index = await documentIndex();

    const scene = await sceneOf(index, "ACME");

    expect(scene.selectedId).toBe(await idOf("ACME"));
    expect(linesIn(scene, (id) => nameOf(index, id))).toEqual([
      "folderCredential: Admin ACME > ACME",
    ]);
    expect(scene.legend).toEqual(["folderCredential"]);
  });

  it("joins a credential to who uses it and fades the others (S10)", async () => {
    const index = await documentIndex();

    const scene = await sceneOf(index, "Admin ACME");

    expect(scene.mode).toBe("systems");
    expect(scene.centre.name).toBe("Clienti");
    expect(linesIn(scene, (id) => nameOf(index, id))).toEqual([
      "usage: Admin ACME > ACME",
      "usage: Admin ACME > db01",
      "usage: Admin ACME > ts01",
      "usage: ACME > web01",
      "usage: ACME > dc01",
    ]);
    expect(scene.faded?.reason).toBe("usage");
    expect([...(scene.faded?.ids ?? [])].map((id) => nameOf(index, id))).toEqual(["kiosk"]);
  });

  it("fades what the search did not find and counts what it found (S8)", async () => {
    const index = await documentIndex();
    const found = new Set([await idOf("web01")]);

    const scene = await sceneOf(index, "web01", found);

    expect(scene.results).toEqual({ found: 1, total: 4 });
    expect([...(scene.faded?.ids ?? [])].map((id) => nameOf(index, id)).sort()).toEqual([
      "Admin ACME",
      "bastion",
      "db01",
      "dc01",
      "kiosk",
      "ts01",
    ]);
  });

  it("shows the document, with a node not supported outside the orbits (S11)", async () => {
    const index = await documentIndex();

    const scene = await sceneOf(index, "vnc-legacy");

    expect(scene.centre).toMatchObject({ id: null, name: "portolano.json", unit: "nodes" });
    expect(scene.centre.count).toBe(index.entries.size);
    expect(namesOf(scene.unsupported)).toEqual(["vnc-legacy"]);
    expect(scene.selectedId).toBe(await idOf("vnc-legacy"));
  });

  it("opens the system of the selected node among its sibling folders (3b)", async () => {
    const index = await documentIndex("large");

    const scene = await sceneOf(index, "web01");

    expect(scene.mode).toBe("systems");
    // The count of the index: the 40 hosts and their 5 folders.
    expect(scene.centre).toMatchObject({ name: "ACME", count: 45 });
    const systems = scene.ring.flatMap((item) => (item.kind === "system" ? [item.system] : []));
    expect(systems.map((system) => [system.name, system.count, system.open])).toEqual([
      ["Web", 12, true],
      ["Database", 6, false],
      ["Windows", 9, false],
      ["Rete", 5, false],
      ["App", 8, false],
    ]);
    expect(linesIn(scene, (id) => nameOf(index, id))).toEqual([
      "route: you > bastion > web01",
      "card: web01 > card",
    ]);
    expect(scene.legend).toEqual(["ssh", "rdp", "route"]);
  });

  it("shows only the centre of a flat folder of more than 16 elements (DEC-051.4)", async () => {
    const index = await documentIndex("large");

    const scene = await sceneOf(index, "Archivio");

    expect(scene.mode).toBe("overflow");
    expect(scene.centre).toMatchObject({ name: "Archivio", count: 20 });
    expect([...scene.inner, ...scene.outer, ...scene.ring]).toEqual([]);
  });

  it("draws the empty orbits of an empty document (S9)", () => {
    const scene = buildScene({
      index: indexTree({ name: "nuovo", nodes: [] }),
      selectedId: null,
      links: NO_LINKS,
      found: null,
      documentName: "nuovo.json",
    });

    expect(scene.mode).toBe("empty");
    expect(scene.centre).toMatchObject({ name: "nuovo.json", count: 0, unit: "nodes" });
  });

  it("adds the dashed nodes and lines of a preview", async () => {
    const index = await documentIndex();
    const acme = await idOf("ACME");
    const scene = buildScene({
      index,
      selectedId: acme,
      links: NO_LINKS,
      found: null,
      documentName: "portolano.json",
      preview: {
        nodes: [{ id: "new", name: "web02", kind: "ssh", parentId: acme }],
        lines: [
          { key: "chain", stops: [{ kind: "you" }, { kind: "node", id: "new" }], tone: "accent" },
        ],
      },
    });

    expect(scene.inner.map((node) => [node.name, node.ghost])).toContainEqual(["web02", true]);
    expect(scene.lines.map((line) => [line.kind, line.tone])).toEqual([["extra", "accent"]]);
  });
});
