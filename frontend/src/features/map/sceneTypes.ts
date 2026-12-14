import type { NodeKind } from "../../components/nodeKind";

/** A node drawn on the map. */
export interface MapNode {
  id: string;
  /** Its name, as the document has it (the map makes it visible). */
  name: string;
  kind: NodeKind;
  /** Its own colour, a plain `#RRGGBB`, as the index shows it. */
  color: string | undefined;
  /** A node of a preview (the editor, the import): dashed, not to select. */
  ghost: boolean;
}

/** A subfolder on the orbit of the centre (3b), with its nodes on its circle. */
export interface MapSystem {
  id: string;
  name: string;
  /** All the elements inside it. */
  count: number;
  /** The system of the selected node: large, its nodes named. */
  open: boolean;
  /**
   * The nodes on its circle: those of the open system (only the selected
   * one past `MAP.maxElements`), the dots of a closed one (as many as fit).
   */
  nodes: readonly MapNode[];
}

/** What goes on the orbit of the systems: a subfolder, or a node beside them. */
export type RingItem = { kind: "node"; node: MapNode } | { kind: "system"; system: MapSystem };

/** The disc at the centre. */
export interface MapCentre {
  /** The folder; `null`: the document itself, which nobody selects. */
  id: string | null;
  /**
   * The name of the folder. The document has none on the map: its count is
   * its title, as in S11 (its file is named by the bar).
   */
  name: string;
  /** Its elements, and whether the count says «elementi» (a folder) or «nodi» (the document). */
  count: number;
  unit: "elements" | "nodes";
}

/** How the map lays its nodes out. */
export type MapMode =
  /** The document has no node (S9): empty orbits and the place of the first one. */
  | "empty"
  /** Over 16 direct elements: only the centre and its count (DEC-051.4). */
  | "overflow"
  /** A folder of nodes (2a): its nodes on the inner orbit, the linked ones on the outer. */
  | "simple"
  /** A folder with subfolders (3b): one system for each on the orbit. */
  | "systems";

/** One end of a line: a node drawn, «tu» on the left, the detail card, an edge of the map. */
export type MapAnchor =
  | { kind: "node"; id: string }
  | { kind: "you" }
  | { kind: "card" }
  /** A point on the left or right edge, `at` 0–1 of the height (a card outside the map). */
  | { kind: "edge"; side: "left" | "right"; at: number };

/** What a line means, which gives its colour and its entry in the legend. */
export type LineKind =
  /** «Rotta»: accent, from «tu» through the jump hosts to the node. */
  | "route"
  /** «Credenziale ereditata»: sage, from the credential to the node. */
  | "credential"
  /** «Credenziale predefinita»: sage, from the credential of a folder to the folder (S7). */
  | "folderCredential"
  /** «Utilizzi»: sage, from a credential to who uses it (S10). */
  | "usage"
  /** Neutral, from the node to its detail card (2a). */
  | "card"
  /** A line of another screen (a preview, a problem): its tone and dashes are its own. */
  | "extra";

/** The tones of the lines another screen adds. */
export type MapTone = "accent" | "accent-2" | "neutral";

/** A line between anchors, through each of them in order. */
export interface SceneLine {
  /** Stable while its ends stay: a new one draws itself again. */
  key: string;
  kind: LineKind;
  stops: readonly MapAnchor[];
  tone?: MapTone;
  dashed?: boolean;
  /** The word beside a line of the usages (S10), as the detail lists them. */
  caption?: "direct" | "folderDefault" | "inherited";
}

/** The entries of the legend, for the lines and the nodes the map shows. */
export type LegendEntry = "ssh" | "rdp" | "route" | "credential" | "folderCredential" | "usage";

/** Everything the map draws, before its geometry. */
export interface MapScene {
  mode: MapMode;
  centre: MapCentre;
  /** The selected node, when the map draws it (as a node, a system or the centre). */
  selectedId: string | null;
  /** Simple: the elements of the folder. */
  inner: readonly MapNode[];
  /** Simple: its sibling and linked nodes. */
  outer: readonly MapNode[];
  /** Systems: the subfolders and the nodes beside them, in the order of the tree. */
  ring: readonly RingItem[];
  /** The nodes not supported, outside the orbits (S11). */
  unsupported: readonly MapNode[];
  lines: readonly SceneLine[];
  /** The drawn ids faded: they do not match the search (S8) or do not use the credential (S10). */
  faded: { ids: ReadonlySet<string>; reason: "search" | "usage" } | null;
  /** In a search: the elements of the centre found, over all of them (S8). */
  results: { found: number; total: number } | null;
  legend: readonly LegendEntry[];
}

/** A node of a preview (phase 6): it does not exist yet, it goes into `parentId`. */
export interface MapGhost {
  id: string;
  name: string;
  kind: NodeKind;
  /** Its folder; `null`: the root. */
  parentId: string | null;
}

/** A line another screen adds: a preview (phase 6), a problem to its node (phase 7a). */
export interface MapExtraLine {
  key: string;
  stops: readonly MapAnchor[];
  tone: MapTone;
  /** Dashed lines fade in; the others draw themselves. */
  dashed?: boolean;
}

/** What another screen adds on the map, dashed. */
export interface MapPreview {
  nodes?: readonly MapGhost[];
  lines?: readonly MapExtraLine[];
}
