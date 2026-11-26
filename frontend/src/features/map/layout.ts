import { MAP } from "../../design/tokens";
import { at, type Circle, curve, moveTo, type Point, type Rect, textSize } from "./geometry";
import type { MapLayout, PlacedLine, PlacedNode, PlacedOrbit, PlacedSystem } from "./layoutTypes";
import { coverOf, placeLabels, type Unlabelled } from "./placeLabels";
import { type Frame, placeSimple, placeSystems, placeUnsupported } from "./placeNodes";
import type { MapAnchor, MapScene, SceneLine } from "./sceneTypes";

/** The order of the lines of a kind, for their delays (2a: route, credential, card). */
const LINE_ORDER = { route: 0, folderCredential: 0, usage: 0, credential: 1, card: 2, extra: 0 };

/** The tables of the mode scaled to the box, centred in it. */
function frameOf(scene: MapScene, width: number, height: number) {
  const table = scene.mode === "systems" ? MAP.systems : MAP.simple;
  const fit = Math.min(width / table.box.width, height / table.box.height);
  const scale = Math.min(MAP.maxScale, Math.max(MAP.minScale, fit));
  const left = (width - table.box.width * scale) / 2;
  const top = (height - table.box.height * scale) / 2;
  const frame: Frame = {
    scale,
    place: (point) => ({ x: left + point.x * scale, y: top + point.y * scale }),
  };
  return { table, frame };
}

/** The box of the text at the centre: the name over its count, centred on the disc. */
function centreText(centre: Point, name: string, count: string): Rect {
  const title = textSize(name, MAP.centreFontPx, true, MAP.labelMaxPx);
  const line =
    count === ""
      ? { width: 0, height: 0 }
      : textSize(count, MAP.countFontPx, false, MAP.labelMaxPx);
  const width = Math.max(title.width, line.width);
  const height = title.height + line.height;
  return { x: centre.x - width / 2, y: centre.y - height / 2, width, height };
}

/** The lines through their anchors, bent like the routes of the tables. */
function placeLines(
  lines: readonly SceneLine[],
  places: ReadonlyMap<string, Point>,
  centre: Point,
  width: number,
  height: number,
): PlacedLine[] {
  const counts = new Map<string, number>();
  return lines.flatMap((line) => {
    const points: { point: Point; level: boolean }[] = [];
    line.stops.forEach((stop: MapAnchor, position) => {
      if (stop.kind === "node") {
        const point = places.get(stop.id);
        if (point) points.push({ point, level: false });
      } else if (stop.kind === "you") {
        // «tu» comes from the left, level with the first stop after it.
        const next = line.stops[position + 1];
        const after = next?.kind === "node" ? places.get(next.id) : undefined;
        points.push({ point: { x: 0, y: after?.y ?? centre.y }, level: true });
      } else if (stop.kind === "card") {
        const point = { x: width + MAP.cardLinkGapPx, y: height * MAP.cardLinkY };
        points.push({ point, level: true });
      } else {
        points.push({
          point: { x: stop.side === "left" ? 0 : width, y: stop.at * height },
          level: true,
        });
      }
    });
    const first = points[0];
    if (!first || points.length < 2) return [];
    const d = [
      moveTo(first.point),
      ...points.slice(1).map((to, position) => {
        const from = points[position] ?? first;
        return curve(from.point, to.point, centre, from.level || to.level);
      }),
    ].join(" ");
    const seen = counts.get(line.kind) ?? 0;
    counts.set(line.kind, seen + 1);
    return [
      {
        key: line.key,
        kind: line.kind,
        d,
        tone: line.tone,
        dashed: line.dashed ?? false,
        order: LINE_ORDER[line.kind] + seen,
      },
    ];
  });
}

/**
 * The geometry of `scene` in a box `width` × `height` (handoff, «La carta a
 * orbite»): the tables scaled on the box, the texts at their size, each
 * label where it finds room. `count` is the text under the name of the
 * centre. Pure: the same scene in the same box is the same map.
 */
export function layoutMap(
  scene: MapScene,
  width: number,
  height: number,
  count: string,
): MapLayout {
  const { table, frame } = frameOf(scene, width, height);
  const s = frame.scale;
  const centrePoint = frame.place(table.centre);
  const centreDisc: Circle = { ...centrePoint, r: table.centreR * s };
  const selectedCentre = scene.centre.id !== null && scene.centre.id === scene.selectedId;
  const root = scene.centre.id === null;
  const text = centreText(centrePoint, root ? count : scene.centre.name, root ? "" : count);

  let placed: { nodes: Unlabelled[]; orbits: PlacedOrbit[]; systems: PlacedSystem[] };
  if (scene.mode === "systems") placed = placeSystems(scene, frame, centrePoint);
  else placed = placeSimple(scene, frame, centrePoint);
  const taken = [centreDisc, ...placed.nodes.map(coverOf), ...placed.systems];
  const unsupported = placeUnsupported(scene, frame, table.box.width, taken);
  const legendHeight = scene.legend.length * MAP.legendLinePx;
  const legend: Rect | null =
    scene.legend.length === 0
      ? null
      : {
          x: MAP.legendInsetX,
          y: height - MAP.legendInsetY - legendHeight,
          width: MAP.legendWidthPx,
          height: legendHeight,
        };
  const nodes: PlacedNode[] = placeLabels(
    [...placed.nodes, ...unsupported],
    legend ? [text, legend] : [text],
    [centreDisc, ...placed.systems],
    width,
    height,
  );

  const places = new Map<string, Point>();
  if (scene.centre.id !== null) places.set(scene.centre.id, centrePoint);
  placed.systems.forEach((system) => places.set(system.system.id, system));
  nodes.forEach((node) => places.set(node.node.id, node));

  const placeholder =
    scene.mode === "empty"
      ? {
          ...at(centrePoint, MAP.simple.innerR * s, MAP.simple.innerStartDeg),
          r: MAP.placeholderR * s,
        }
      : null;
  return {
    width,
    height,
    scale: s,
    centre: {
      ...centreDisc,
      id: scene.centre.id,
      text,
      halo: selectedCentre ? MAP.centreHaloR * s : null,
    },
    orbits: placed.orbits,
    systems: placed.systems,
    nodes,
    lines: placeLines(scene.lines, places, centrePoint, width, height),
    placeholder,
    legend,
  };
}
