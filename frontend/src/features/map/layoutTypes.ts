import type { OrbitPeriod } from "../../design/motion/Orbit";
import type { Circle, LabelAnchor, Rect } from "./geometry";
import type { LineKind, MapNode, MapSystem, MapTone } from "./sceneTypes";

/** A label that found room: it overlaps no other label, no node and no text of the map. */
export interface PlacedLabel {
  anchor: LabelAnchor;
  box: Rect;
  /** The large label of the selected node, in the font of the titles. */
  large: boolean;
  /** In the view by systems: 12 px, the selected 18 px (3b). */
  compact: boolean;
}

/** A node with its place, in the CSS pixels of the box of the map. */
export interface PlacedNode extends Circle {
  node: MapNode;
  /** On an orbit or a system, a dot of a closed system, or outside the orbits (S11). */
  role: "orbit" | "dot" | "unsupported";
  selected: boolean;
  /** The radius of the halo of the selected node. */
  halo: number | null;
  label: PlacedLabel | null;
  /** Its place in the entrance in sequence. */
  order: number;
}

export interface PlacedSystem extends Circle {
  system: MapSystem;
  order: number;
}

/** A dotted orbit around the centre, and the small dot that rides it (2a). */
export interface PlacedOrbit {
  r: number;
  /** The dashes of the inner (`1 10`) or the outer orbit (`1 13`). */
  dash: "inner" | "outer";
  period: OrbitPeriod;
  reverse: boolean;
  rider: { degrees: number; r: number; tone: "accent" | "accent-2" } | null;
}

export interface PlacedLine {
  key: string;
  kind: LineKind;
  /** The SVG path. */
  d: string;
  tone: MapTone | undefined;
  dashed: boolean;
  /** Its place among the lines. */
  order: number;
  /** Its own delay before it draws itself, after the 450 ms of every line. */
  delay: number;
  /** The word beside a line of the usages (S10), where it found room. */
  caption: { text: string; box: Rect } | null;
}

/** The disc at the centre, its text and the halo of a selected folder (S7). */
export interface PlacedCentre extends Circle {
  id: string | null;
  text: Rect;
  halo: number | null;
}

/** Everything the map draws, placed in a box `width` × `height`. */
export interface MapLayout {
  width: number;
  height: number;
  /** The factor from the tables to the box. */
  scale: number;
  centre: PlacedCentre;
  orbits: readonly PlacedOrbit[];
  systems: readonly PlacedSystem[];
  nodes: readonly PlacedNode[];
  lines: readonly PlacedLine[];
  /** The place of the first node of an empty document (S9). */
  placeholder: Circle | null;
  /** The room of the legend, down on the left. */
  legend: Rect | null;
}
