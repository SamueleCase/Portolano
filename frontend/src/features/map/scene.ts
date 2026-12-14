import { nodeColor } from "../../components/nodeColor";
import { MAP } from "../../design/tokens";
import type { TreeIndex } from "../tree/treeModel";
import { childIdsOf, focusOf, isInside, type MapFocus, withAncestors } from "./focus";
import type { MapLinks } from "./mapLinks";
import { linesOf } from "./sceneLines";
import type {
  MapCentre,
  MapGhost,
  MapNode,
  MapPreview,
  MapScene,
  MapSystem,
  RingItem,
} from "./sceneTypes";

export interface SceneInput {
  index: TreeIndex;
  selectedId: string | null;
  links: MapLinks;
  /** The ids the search of the bar found; `null`: no search. */
  found: ReadonlySet<string> | null;
  preview?: MapPreview | undefined;
}

/**
 * How many dots a closed system shows: as many as fit on its smallest circle
 * (78 px) with 3 px between them; its count says how many there are.
 */
const CLOSED_DOTS = Math.floor((Math.PI * MAP.systems.closedMinD) / (MAP.systems.closedNodeD + 3));

function mapNode(index: TreeIndex, id: string): MapNode | undefined {
  const entry = index.entries.get(id);
  if (!entry) return undefined;
  const { node } = entry;
  return { id, name: node.name, kind: entry.kind, color: nodeColor(node.color), ghost: false };
}

function ghostNode(ghost: MapGhost): MapNode {
  return { id: ghost.id, name: ghost.name, kind: ghost.kind, color: undefined, ghost: true };
}

function nodesOf(index: TreeIndex, ids: readonly string[]): MapNode[] {
  return ids.flatMap((id) => mapNode(index, id) ?? []);
}

function centreOf(index: TreeIndex, focus: MapFocus): MapCentre {
  const entry = focus.centre === null ? undefined : index.entries.get(focus.centre);
  return entry
    ? { id: entry.node.id, name: entry.node.name, count: entry.node.descendants, unit: "elements" }
    : { id: null, name: "", count: index.entries.size, unit: "nodes" };
}

/** The subfolder `id` as a system, open when it holds the selected node. */
function systemOf(index: TreeIndex, id: string, open: boolean, selectedId: string | null) {
  const entry = index.entries.get(id);
  const children = nodesOf(index, childIdsOf(index, id));
  let nodes = children.slice(0, CLOSED_DOTS);
  if (open) {
    nodes =
      children.length <= MAP.maxElements
        ? children
        : children.filter((child) => child.id === selectedId);
  }
  const system: MapSystem = {
    id,
    name: entry?.node.name ?? "",
    count: entry?.node.descendants ?? 0,
    open,
    nodes,
  };
  return system;
}

/** The ids the scene draws, each where a line to it ends. */
function drawnIds(scene: Pick<MapScene, "centre" | "inner" | "outer" | "ring" | "unsupported">) {
  const ids = new Set<string>();
  if (scene.centre.id !== null) ids.add(scene.centre.id);
  for (const node of [...scene.inner, ...scene.outer, ...scene.unsupported]) ids.add(node.id);
  for (const item of scene.ring) {
    if (item.kind === "node") ids.add(item.node.id);
    else {
      ids.add(item.system.id);
      item.system.nodes.forEach((node) => ids.add(node.id));
    }
  }
  return ids;
}

/** The nodes the links join that the map does not draw yet, in order and once. */
function linkedIds(links: MapLinks, selectedId: string | null): string[] {
  const usage = links.usage ? [...links.usage.direct, ...links.usage.inherited] : [];
  const linked = [
    ...links.jumps,
    links.inheritedCredential,
    links.folderCredential,
    ...usage,
  ].filter((id): id is string => id !== null && id !== selectedId);
  return [...new Set(linked)];
}

/**
 * What the map draws for the selected node (handoff, «La carta a orbite»):
 * the folder at the centre, its elements, the nodes its lines join, which
 * nodes the search or the usages fade. Pure: the map is the same for the
 * same tree and the same selection.
 */
export function buildScene(input: SceneInput): MapScene {
  const { index, selectedId, links, found, preview } = input;
  const selected = selectedId === null ? undefined : index.entries.get(selectedId);
  const focus = focusOf(index, selected);
  const centre = centreOf(index, focus);
  const ghosts = preview?.nodes ?? [];
  const childIds = childIdsOf(index, focus.centre);
  const ownGhosts = ghosts.filter((ghost) => ghost.parentId === focus.centre).map(ghostNode);
  const children = [...nodesOf(index, childIds), ...ownGhosts];
  const base = { centre, inner: [], outer: [], ring: [], unsupported: [] };
  const mode =
    index.entries.size === 0 && ghosts.length === 0
      ? "empty"
      : children.length > MAP.maxElements
        ? "overflow"
        : children.some((child) => child.kind === "folder")
          ? "systems"
          : "simple";

  const placed = (() => {
    if (mode === "empty" || mode === "overflow") return base;
    const unsupported = children
      .filter((child) => child.kind === "unsupported")
      .sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId))
      .slice(0, MAP.unsupportedMax);
    const orbiting = children.filter((child) => child.kind !== "unsupported");
    if (mode === "systems") {
      const ring: RingItem[] = orbiting.map((node) =>
        node.kind === "folder" && !node.ghost
          ? { kind: "system", system: systemOf(index, node.id, node.id === focus.open, selectedId) }
          : { kind: "node", node },
      );
      return { ...base, ring, unsupported };
    }
    const shown = new Set([centre.id, ...orbiting.map((node) => node.id)]);
    const linked = nodesOf(
      index,
      linkedIds(links, selectedId).filter((id) => !shown.has(id)),
    );
    const others = ghosts.filter((ghost) => ghost.parentId !== focus.centre).map(ghostNode);
    const siblings =
      centre.id === null
        ? []
        : nodesOf(index, childIdsOf(index, index.entries.get(centre.id)?.parentId ?? null)).filter(
            (node) => node.id !== centre.id && node.kind !== "unsupported" && !shown.has(node.id),
          );
    const near = [...linked, ...others];
    const beyond = near.filter((node) => !siblings.some((other) => other.id === node.id));
    // Too many siblings: only the linked nodes, which the lines need.
    const outer =
      siblings.length + beyond.length <= MAP.maxElements
        ? [...siblings, ...beyond]
        : near.slice(0, MAP.maxElements);
    return { ...base, inner: orbiting, outer, unsupported };
  })();

  const drawn = drawnIds(placed);
  const shownSelected = selectedId !== null && drawn.has(selectedId) ? selectedId : null;
  const lines = linesOf({
    index,
    drawn,
    dots: new Set(
      placed.ring.flatMap((item) =>
        item.kind === "system" && !item.system.open ? item.system.nodes.map((node) => node.id) : [],
      ),
    ),
    mode,
    selected: shownSelected === null ? undefined : selected,
    centreId: centre.id,
    links,
    extra: preview?.lines ?? [],
  });

  const usage = links.usage;
  const keep =
    found !== null
      ? withAncestors(index, found)
      : usage && shownSelected !== null
        ? withAncestors(index, [shownSelected, ...usage.direct, ...usage.inherited])
        : null;
  const faded = keep && {
    ids: new Set([...drawn].filter((id) => id !== centre.id && !keep.has(id))),
    reason: found !== null ? ("search" as const) : ("usage" as const),
  };
  const results =
    found === null || mode === "empty"
      ? null
      : {
          found: [...found].filter((id) => id !== centre.id && isInside(index, id, centre.id))
            .length,
          total: centre.count,
        };
  const legend = [
    ...(mode === "systems" ? (["ssh", "rdp"] as const) : []),
    ...(["route", "credential", "folderCredential", "usage"] as const).filter((kind) =>
      lines.some((line) => line.kind === kind),
    ),
  ];
  return { mode, ...placed, selectedId: shownSelected, lines, faded, results, legend };
}
