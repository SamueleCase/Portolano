import { commands } from "../../bindings";
import { initialFakeState, installFakeBackend, seededFakeState } from "../../test/fakeBackend";
import { idOf, ok } from "../../test/fakeBackendFixtures";
import { indexTree, type TreeIndex } from "../tree/treeModel";
import { linksOf } from "./mapLinks";
import { buildScene } from "./scene";
import type { MapScene } from "./sceneTypes";

/** Helpers of the tests of the map, on the documents of the fake backend. */

/** The sample document, or the large one of the map by systems, served by the fake. */
export async function documentIndex(document: "sample" | "large" = "sample"): Promise<TreeIndex> {
  installFakeBackend(document === "large" ? seededFakeState({ document }) : initialFakeState());
  return indexTree(ok(await commands.tree()));
}

/** The scene of the map with node `name` selected (none: nothing), as the window builds it. */
export async function sceneOf(
  index: TreeIndex,
  name: string | null,
  found: ReadonlySet<string> | null = null,
): Promise<MapScene> {
  const selectedId = name === null ? null : await idOf(name);
  const details = selectedId === null ? undefined : ok(await commands.nodeDetails(selectedId));
  return buildScene({
    index,
    selectedId,
    links: linksOf(details),
    found,
    documentName: "portolano.json",
  });
}

/** The names of `nodes`. */
export function namesOf(nodes: readonly { name: string }[]): string[] {
  return nodes.map((node) => node.name);
}

/** The name of node `id` in `index`. */
export function nameOf(index: TreeIndex, id: string): string {
  return index.entries.get(id)?.node.name ?? id;
}
