import { MAP } from "../../design/tokens";
import type { TreeEntry, TreeIndex } from "../tree/treeModel";

/** The ids of the children of folder `id`; the root's for `null`. */
export function childIdsOf(index: TreeIndex, id: string | null): readonly string[] {
  if (id === null) return index.rootIds;
  return index.entries.get(id)?.node.children.map((child) => child.id) ?? [];
}

function isFolder(index: TreeIndex, id: string): boolean {
  return index.entries.get(id)?.kind === "folder";
}

/** Whether folder `id` (the root for `null`) holds another folder. */
export function hasSubfolders(index: TreeIndex, id: string | null): boolean {
  return childIdsOf(index, id).some((child) => isFolder(index, child));
}

/** Where the map is: the folder at its centre (`null`: the document) and its open system. */
export interface MapFocus {
  centre: string | null;
  /** The subfolder of the centre opened as a system: the one of the selected node (3b). */
  open: string | null;
}

/**
 * The folder the map shows for `selected` (handoff, «La carta a orbite»):
 *
 * - a folder is the centre itself (S7);
 * - a node is on the orbit of its folder (2a); but when that folder holds no
 *   other folder and has at least two sibling folders, the map shows the
 *   folder above, as systems, with the folder of the node open (3b: `web01`
 *   in `ACME/Web`, beside `Database`, `Windows`, …), unless the folder above
 *   has more elements than the map places (DEC-051.4);
 * - nothing selected, or a node at the root: the document.
 */
export function focusOf(index: TreeIndex, selected: TreeEntry | undefined): MapFocus {
  if (selected === undefined) return { centre: null, open: null };
  if (selected.kind === "folder") return { centre: selected.node.id, open: null };
  const parent = selected.parentId;
  if (parent === null) return { centre: null, open: null };
  const grandparent = index.entries.get(parent)?.parentId ?? null;
  const around = childIdsOf(index, grandparent);
  const siblingFolders = around.filter((id) => id !== parent && isFolder(index, id));
  if (
    !hasSubfolders(index, parent) &&
    siblingFolders.length >= 2 &&
    around.length <= MAP.maxElements
  ) {
    return { centre: grandparent, open: parent };
  }
  return { centre: parent, open: null };
}

/** `ids` with every folder that holds one of them. */
export function withAncestors(index: TreeIndex, ids: Iterable<string>): Set<string> {
  const kept = new Set<string>();
  for (const id of ids) {
    for (let current: string | null = id; current !== null && !kept.has(current);) {
      kept.add(current);
      current = index.entries.get(current)?.parentId ?? null;
    }
  }
  return kept;
}

/** Whether `id` is `ancestor` or inside it; everything is inside the document (`null`). */
export function isInside(index: TreeIndex, id: string, ancestor: string | null): boolean {
  if (ancestor === null) return index.entries.has(id);
  for (let current: string | null = id; current !== null;) {
    if (current === ancestor) return true;
    current = index.entries.get(current)?.parentId ?? null;
  }
  return false;
}
