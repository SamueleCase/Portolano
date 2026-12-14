import { MAP } from "../../design/tokens";
import { at, type Circle, circlesOverlap, type Point } from "./geometry";
import type { PlacedOrbit, PlacedSystem } from "./layoutTypes";
import { coverOf, type Unlabelled, wishFor } from "./placeLabels";
import type { MapNode, MapScene, RingItem } from "./sceneTypes";

/** The tables drawn in the box of the map: `scale` from their pixels, centred. */
export interface Frame {
  scale: number;
  place: (point: Point) => Point;
}

/**
 * The halo of a selected node of radius `r`: r 30 around r 19, r 28 around
 * the r 16 of a credential (S10); in the same proportion on a system.
 */
const haloOf = (node: MapNode, r: number) =>
  node.kind === "credential" && r > 0
    ? (r * MAP.credentialHaloR) / MAP.selectedCredentialR
    : (r * MAP.haloR) / MAP.selectedR;

/** The radius of a node on an orbit, in the units of the tables: larger when selected. */
function orbitR(node: MapNode, selectedId: string | null): number {
  if (node.id !== selectedId) return MAP.simple.nodeR;
  return node.kind === "credential" ? MAP.selectedCredentialR : MAP.selectedR;
}

/** A node on a circle around `around` at `degrees`, its label hanging outward. */
function onCircle(
  node: MapNode,
  around: Point,
  radius: number,
  degrees: number,
  r: number,
  scene: MapScene,
  order: number,
): Unlabelled {
  const selected = node.id === scene.selectedId;
  const point = at(around, radius, degrees);
  const halo = selected ? haloOf(node, r) : null;
  return {
    ...point,
    r,
    node,
    role: "orbit",
    selected,
    halo,
    order,
    wish: wishFor(around, point, halo ?? r, selected),
  };
}

/** `count` angles evenly around, from `start`. */
function evenly(count: number, start: number): number[] {
  return Array.from({ length: count }, (_, position) => start + (position * 360) / count);
}

/** The simple case (2a): the folder's nodes on the inner orbit, the linked ones on the outer. */
export function placeSimple(scene: MapScene, frame: Frame, centre: Point) {
  const { simple } = MAP;
  const s = frame.scale;
  const nodeR = (node: MapNode) =>
    orbitR(node, scene.selectedId) * s;
  const inner = evenly(scene.inner.length, simple.innerStartDeg).map((degrees, position) => {
    const node = scene.inner[position] as MapNode;
    return onCircle(
      node,
      centre,
      simple.innerR * s,
      degrees,
      nodeR(node),
      scene,
      3 + position * 0.2,
    );
  });
  const outer = evenly(scene.outer.length, simple.outerStartDeg).map((degrees, position) => {
    const node = scene.outer[position] as MapNode;
    return onCircle(
      node,
      centre,
      simple.outerR * s,
      degrees,
      nodeR(node),
      scene,
      5 + position * 0.2,
    );
  });
  const orbits: PlacedOrbit[] = [
    {
      r: simple.outerR * s,
      dash: "outer",
      period: "medium",
      reverse: false,
      rider: { degrees: 0, r: simple.outerRiderR * s, tone: "accent-2" },
    },
    {
      r: simple.innerR * s,
      dash: "inner",
      period: "inner",
      reverse: true,
      rider: { degrees: 90, r: simple.innerRiderR * s, tone: "accent" },
    },
  ];
  return { nodes: [...inner, ...outer], orbits, systems: [] as PlacedSystem[] };
}

/** The diameter an item takes on the orbit of the systems, in the units of the tables. */
function footprint(
  item: RingItem,
  closed: { min: number; max: number },
  selectedId: string | null,
) {
  const { systems } = MAP;
  if (item.kind === "node") {
    return 2 * (item.node.id === selectedId ? MAP.haloR : MAP.simple.nodeR);
  }
  if (item.system.open) return systems.openD;
  if (closed.max === closed.min) return (systems.closedMinD + systems.closedMaxD) / 2;
  const share = (item.system.count - closed.min) / (closed.max - closed.min);
  return systems.closedMinD + share * (systems.closedMaxD - systems.closedMinD);
}

/**
 * The angles of the items on the orbit of the systems: each takes the angle
 * its diameter covers, the rest is shared evenly between them; when they do
 * not fit they all shrink.
 */
function ringAngles(diameters: number[]): { degrees: number[]; diameters: number[] } {
  const { orbitR, marginPx, startDeg } = MAP.systems;
  let sizes = diameters;
  const halfAngle = (d: number) =>
    (Math.asin(Math.min(1, (d / 2 + marginPx) / orbitR)) * 180) / Math.PI;
  for (let step = 0; step < 8; step++) {
    const total = sizes.reduce((sum, d) => sum + 2 * halfAngle(d), 0);
    if (total <= 360) break;
    sizes = sizes.map((d) => d * (360 / total) * 0.98);
  }
  const halves = sizes.map(halfAngle);
  const gap = (360 - halves.reduce((sum, half) => sum + 2 * half, 0)) / Math.max(1, sizes.length);
  const degrees: number[] = [];
  halves.forEach((half, position) => {
    const previous = degrees.at(-1);
    degrees.push(
      previous === undefined ? startDeg : previous + (halves[position - 1] ?? 0) + gap + half,
    );
  });
  return { degrees, diameters: sizes };
}

/** The case with subfolders (3b): one system for each on the orbit, the nodes beside them. */
export function placeSystems(scene: MapScene, frame: Frame, centre: Point) {
  const { systems: table } = MAP;
  const s = frame.scale;
  const counts = scene.ring.flatMap((item) =>
    item.kind === "system" && !item.system.open ? [item.system.count] : [],
  );
  const closed = { min: Math.min(...counts), max: Math.max(...counts) };
  const { degrees, diameters } = ringAngles(
    scene.ring.map((item) => footprint(item, closed, scene.selectedId)),
  );
  const shrink = (d: number, wanted: number) => (wanted === 0 ? 1 : d / wanted);
  const nodes: Unlabelled[] = [];
  const systems: PlacedSystem[] = [];
  scene.ring.forEach((item, position) => {
    const angle = degrees[position] ?? 0;
    const d = diameters[position] ?? 0;
    const point = at(centre, table.orbitR * s, angle);
    if (item.kind === "node") {
      const r = orbitR(item.node, scene.selectedId) * s;
      nodes.push(onCircle(item.node, centre, table.orbitR * s, angle, r, scene, 2 + position));
      return;
    }
    const { system } = item;
    const k = shrink(d, footprint(item, closed, scene.selectedId));
    systems.push({ ...point, r: (d / 2) * s, system, order: 2 + position });
    const start = system.open ? table.openNodesStartDeg : table.closedNodesStartDeg;
    evenly(system.nodes.length, start).forEach((nodeDegrees, place) => {
      const node = system.nodes[place] as MapNode;
      const selected = node.id === scene.selectedId;
      const size = system.open
        ? selected
          ? table.selectedNodeD
          : table.openNodeD
        : table.closedNodeD;
      const r = (size / 2) * s * k;
      const placed = onCircle(
        node,
        point,
        (d / 2) * s,
        nodeDegrees,
        r,
        scene,
        2 + position + place * 0.15,
      );
      nodes.push(system.open ? placed : { ...placed, role: "dot", wish: null });
    });
  });
  const orbits: PlacedOrbit[] = [
    { r: table.orbitR * s, dash: "outer", period: "long", reverse: false, rider: null },
  ];
  return { nodes, orbits, systems };
}

/**
 * The nodes not supported (S11), outside the orbits: down from the top right
 * corner of the tables, each in the first place that touches nothing drawn.
 */
export function placeUnsupported(
  scene: MapScene,
  frame: Frame,
  tableWidth: number,
  taken: readonly Circle[],
): Unlabelled[] {
  const s = frame.scale;
  const placed: Unlabelled[] = [];
  let slot = 0;
  for (const node of scene.unsupported) {
    const selected = node.id === scene.selectedId;
    const r = MAP.unsupportedR * s;
    const halo = selected ? MAP.unsupportedHaloR * s : null;
    for (; slot < MAP.unsupportedMax * 3; slot++) {
      const point = frame.place({
        x: tableWidth - MAP.unsupportedInsetPx,
        y: MAP.unsupportedInsetPx + slot * MAP.unsupportedStepPx,
      });
      const cover = { ...point, r: (halo ?? r) + MAP.systems.marginPx * s };
      if ([...taken, ...placed.map(coverOf)].some((other) => circlesOverlap(cover, other)))
        continue;
      const left = { x: point.x + 1, y: point.y };
      placed.push({
        ...point,
        r,
        node,
        role: "unsupported",
        selected,
        halo,
        order: 6 + placed.length * 0.2,
        // The label on its left, where the map is.
        wish: { ...wishFor(left, point, halo ?? r, false), large: selected },
      });
      slot++;
      break;
    }
  }
  return placed;
}
