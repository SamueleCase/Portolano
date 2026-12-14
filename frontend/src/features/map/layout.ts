import { MAP } from "../../design/tokens";
import { at, type Circle, type Point, type Rect, textSize } from "./geometry";
import type { MapLayout, PlacedOrbit, PlacedSystem } from "./layoutTypes";
import { coverOf, placeLabels, type Unlabelled } from "./placeLabels";
import { type Obstacle, type Place, placeLines } from "./placeLines";
import { type Frame, placeSimple, placeSystems, placeUnsupported } from "./placeNodes";
import type { MapScene } from "./sceneTypes";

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

/**
 * The box of the text at the centre: the name over its count, centred on
 * the disc; the document has its count for title, in Caprasimo 17 (S11).
 */
function centreText(centre: Point, name: string, count: string): Rect {
  const font = count === "" ? MAP.rootFontPx : MAP.centreFontPx;
  const title = textSize(name, font, true, MAP.labelMaxPx);
  const line =
    count === ""
      ? { width: 0, height: 0 }
      : textSize(count, MAP.countFontPx, false, MAP.labelMaxPx);
  const width = Math.max(title.width, line.width);
  const height = title.height + line.height;
  return { x: centre.x - width / 2, y: centre.y - height / 2, width, height };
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

  const systemsView = scene.mode === "systems";
  let placed: { nodes: Unlabelled[]; orbits: PlacedOrbit[]; systems: PlacedSystem[] };
  if (systemsView) placed = placeSystems(scene, frame, centrePoint);
  else placed = placeSimple(scene, frame, centrePoint);
  const taken = [centreDisc, ...placed.nodes.map(coverOf), ...placed.systems];
  const unsupported = placeUnsupported(scene, frame, table.box.width, taken);
  const all = [...placed.nodes, ...unsupported];
  const legend = legendBox(scene, systemsView, height);

  // The lines first: they go round the nodes, and the labels keep clear of them.
  const places = new Map<string, Place>();
  if (scene.centre.id !== null) places.set(scene.centre.id, { ...centreDisc, clip: true });
  placed.systems.forEach((system) => places.set(system.system.id, { ...system, clip: true }));
  all.forEach((node) => places.set(node.node.id, { ...node, clip: false }));
  const obstacles: Obstacle[] = [
    { ...centreDisc, id: scene.centre.id ?? "" },
    ...placed.systems.map((system) => ({ ...system, id: system.system.id })),
    ...all.map((node) => ({ ...coverOf(node), id: node.node.id })),
  ];
  const detour =
    (systemsView
      ? (table.centreR + MAP.systems.orbitR) / 2
      : (MAP.simple.innerR + MAP.simple.outerR) / 2) * s;
  const lines = placeLines({
    lines: scene.lines,
    places,
    obstacles,
    centre: centrePoint,
    detour,
    width,
    height,
  });

  const labelled = placeLabels({
    nodes: all,
    captions: lines.lines.flatMap((line) => (line.caption ? [line.caption.box] : [])),
    fixed: legend ? [text, legend] : [text],
    discs: [centreDisc, ...placed.systems],
    lines: lines.passed,
    width,
    height,
    fonts: systemsView
      ? { label: MAP.systems.labelFontPx, selected: MAP.systems.selectedFontPx }
      : { label: MAP.labelFontPx, selected: MAP.selectedFontPx },
    compact: systemsView,
  });
  let caption = 0;
  const placedLines = lines.lines.map((line) => {
    if (!line.caption) return line;
    const kept = labelled.captions[caption++] ?? false;
    return kept ? line : { ...line, caption: null };
  });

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
    nodes: labelled.nodes,
    lines: placedLines,
    placeholder,
    legend,
  };
}

/** The room of the legend, down on the left: a column, or one line by systems (3b). */
function legendBox(scene: MapScene, row: boolean, height: number): Rect | null {
  const entries = scene.legend.length;
  if (entries === 0) return null;
  const boxHeight = row ? MAP.legendLinePx : entries * MAP.legendLinePx;
  return {
    x: MAP.legendInsetX,
    y: height - MAP.legendInsetY - boxHeight,
    width: row ? entries * MAP.legendEntryPx : MAP.legendWidthPx,
    height: boxHeight,
  };
}
