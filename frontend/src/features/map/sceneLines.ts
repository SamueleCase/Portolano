import { isConnection } from "../../components/nodeKind";
import type { TreeEntry, TreeIndex } from "../tree/treeModel";
import type { MapLinks } from "./mapLinks";
import type { LineKind, MapAnchor, MapExtraLine, MapMode, SceneLine } from "./sceneTypes";

interface LinesInput {
  index: TreeIndex;
  /** The ids the map draws. */
  drawn: ReadonlySet<string>;
  /** The dots of the closed systems: the usages end on the edge of their system. */
  dots: ReadonlySet<string>;
  mode: MapMode;
  /** The selected node, if the map draws it. */
  selected: TreeEntry | undefined;
  centreId: string | null;
  links: MapLinks;
  extra: readonly MapExtraLine[];
}

function anchorKey(anchor: MapAnchor): string {
  switch (anchor.kind) {
    case "node":
      return anchor.id;
    case "edge":
      return `${anchor.side}:${anchor.at}`;
    default:
      return anchor.kind;
  }
}

/**
 * The lines of the selected node (handoff, «La carta a orbite»), each stop
 * on a node the map draws: a node it does not draw is reached through the
 * folder that holds it, if the map draws that one, and is left out
 * otherwise.
 */
export function linesOf(input: LinesInput): SceneLine[] {
  const { index, drawn, dots, mode, selected, centreId, links, extra } = input;

  // The route goes through the dot of a jump host; the usages stop at the edge
  // of its closed system, not to cross its name (S10).
  const anchor = (id: string | null, onDots: boolean): MapAnchor | undefined => {
    for (let current = id; current !== null;) {
      if (drawn.has(current) && (onDots || !dots.has(current))) return { kind: "node", id: current };
      current = index.entries.get(current)?.parentId ?? null;
    }
    return undefined;
  };
  const resolve = (stop: MapAnchor, onDots: boolean): MapAnchor | undefined =>
    stop.kind === "node" ? anchor(stop.id, onDots) : stop;

  const lines: SceneLine[] = [];
  const add = (
    kind: LineKind,
    wanted: readonly (MapAnchor | undefined)[],
    extraLine?: MapExtraLine,
    caption?: SceneLine["caption"],
  ) => {
    const stops: MapAnchor[] = [];
    for (const stop of wanted) {
      const resolved = stop && resolve(stop, kind !== "usage");
      const last = stops.at(-1);
      // Two stops in the same place (two nodes inside one closed system) are one.
      if (resolved && (last === undefined || anchorKey(last) !== anchorKey(resolved))) {
        stops.push(resolved);
      }
    }
    if (stops.length < 2) return;
    const key = `${extraLine?.key ?? kind}:${stops.map(anchorKey).join(">")}`;
    if (lines.some((line) => line.key === key)) return;
    const line: SceneLine = extraLine
      ? { key, kind, stops, tone: extraLine.tone, dashed: extraLine.dashed ?? false }
      : { key, kind, stops };
    lines.push(caption ? { ...line, caption } : line);
  };
  const node = (id: string | null): MapAnchor | undefined =>
    id === null ? undefined : { kind: "node", id };

  if (selected) {
    const id = selected.node.id;
    if (isConnection(selected.kind) && links.jumps.length > 0) {
      add("route", [{ kind: "you" }, ...links.jumps.map(node), node(id)]);
    }
    // The line of the credential crossed the names in the view by systems (3b).
    if (mode === "simple" && links.inheritedCredential !== null) {
      add("credential", [node(links.inheritedCredential), node(id)]);
    }
    if (selected.kind === "folder" && id === centreId && links.folderCredential !== null) {
      add("folderCredential", [node(links.folderCredential), node(id)]);
    }
    const usage = links.usage;
    if (selected.kind === "credential" && usage) {
      const direct = new Set(usage.direct);
      // Each with the word of the detail: «credenziale predefinita» for a folder.
      usage.direct.forEach((user) => {
        const folder = index.entries.get(user)?.kind === "folder";
        add("usage", [node(id), node(user)], undefined, folder ? "folderDefault" : "direct");
      });
      // An inherited use comes from the folder that refers to the credential.
      usage.inherited.forEach((user) => {
        let from: string | null = index.entries.get(user)?.parentId ?? null;
        while (from !== null && !direct.has(from)) from = index.entries.get(from)?.parentId ?? null;
        add("usage", [node(from ?? id), node(user)], undefined, "inherited");
      });
    }
    if (isConnection(selected.kind)) add("card", [node(id), { kind: "card" }]);
  }
  extra.forEach((line) => {
    add("extra", line.stops, line);
  });
  return lines;
}
