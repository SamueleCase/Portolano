import { MAP } from "../../design/tokens";
import {
  type Circle,
  type LabelAnchor,
  labelAnchor,
  labelBox,
  type Point,
  type Rect,
  rectHitsCircle,
  rectInside,
  rectsOverlap,
  textSize,
} from "./geometry";
import type { PlacedLabel, PlacedNode } from "./layoutTypes";

/** A node whose label still has to find room. */
export type Unlabelled = Omit<PlacedNode, "label"> & {
  /** Where its label would hang; `null`: a node without a label (a dot). */
  wish: { anchor: LabelAnchor; large: boolean } | null;
};

/**
 * The wish of a node at `point`, on a circle around `around`: its label
 * hangs outside the circle, past the node (past the halo of the selected
 * one), on the side it points to.
 */
export function wishFor(around: Point, point: Point, visible: number, selected: boolean) {
  const distance = Math.hypot(point.x - around.x, point.y - around.y);
  const degrees =
    distance === 0 ? 0 : (Math.atan2(point.y - around.y, point.x - around.x) * 180) / Math.PI;
  const gap = selected ? MAP.selectedLabelGapPx : MAP.labelGapPx;
  return {
    anchor: labelAnchor(around, distance + visible + gap, degrees, selected),
    large: selected,
  };
}

/** The circle a node covers: the halo of the selected one. */
export function coverOf(node: Pick<PlacedNode, "x" | "y" | "r" | "halo">): Circle {
  return { x: node.x, y: node.y, r: node.halo ?? node.r };
}

/**
 * The places around a selected node its label can take, after the one it
 * wishes: on either side, above, under and on the diagonals, past its halo.
 */
function aroundNode(node: Unlabelled, large: boolean): LabelAnchor[] {
  const gap = (node.halo ?? node.r) + MAP.selectedLabelGapPx;
  const slant = gap * Math.SQRT1_2;
  const rise = (dy: number) => (dy < 0 ? "above" : dy > 0 ? "below" : "beside");
  const places: [number, number, LabelAnchor["side"]][] = [
    [gap, 0, "start"],
    [-gap, 0, "end"],
    [0, -gap, "middle"],
    [0, gap, "middle"],
    [slant, -slant, "start"],
    [-slant, -slant, "end"],
    [slant, slant, "start"],
    [-slant, slant, "end"],
  ];
  return places.map(([dx, dy, side]) => ({
    x: node.x + dx,
    y: node.y + dy,
    side,
    rise: large || dy !== 0 ? rise(dy) : "beside",
  }));
}

export interface LabelsInput {
  nodes: readonly Unlabelled[];
  /** The captions of the lines (S10), placed after the selected label if they find room. */
  captions: readonly Rect[];
  /** Texts that are always there: the centre, the legend. */
  fixed: readonly Rect[];
  /** The discs of the centre and of the systems, with their names and counts. */
  discs: readonly Circle[];
  /** The points the lines pass through. */
  lines: readonly Circle[];
  width: number;
  height: number;
  /** The sizes of the labels and of the selected one. */
  fonts: { label: number; selected: number };
  compact: boolean;
}

/**
 * Gives each node its label where it finds room (handoff, «Requisiti che le
 * tavole non mostrano»: no labels over each other, for any number of
 * nodes). The selected node first, in the first of its places that lies in
 * the box and over no node, disc, text or line; then the captions of the
 * lines; then the others in the order of `nodes`, each where it wishes or
 * nowhere: unnamed on the map, they are named in the index and to the screen
 * readers.
 */
export function placeLabels(input: LabelsInput) {
  const { nodes, captions, fixed, discs, lines, width, height, fonts, compact } = input;
  const taken: Rect[] = [...fixed];
  const covers = nodes.map(coverOf);
  const labels = new Map<Unlabelled, PlacedLabel>();

  const fits = (box: Rect, own: Circle | null, crossLines: boolean) =>
    rectInside(box, width, height) &&
    !taken.some((other) => rectsOverlap(box, other)) &&
    !discs.some((disc) => rectHitsCircle(box, disc)) &&
    !covers.some(
      (cover) => !(own && cover.x === own.x && cover.y === own.y) && rectHitsCircle(box, cover),
    ) &&
    !(crossLines && lines.some((point) => rectHitsCircle(box, point)));

  const place = (node: Unlabelled) => {
    if (!node.wish) return;
    const { large } = node.wish;
    const size = textSize(node.node.name, large ? fonts.selected : fonts.label, large, MAP.labelMaxPx);
    const own = coverOf(node);
    const anchors = node.selected ? [node.wish.anchor, ...aroundNode(node, large)] : [node.wish.anchor];
    // The selected name is cut shorter rather than hidden.
    const widths = node.selected ? [1, 0.75, 0.5] : [1];
    for (const share of widths) {
      for (const anchor of anchors) {
        const box = labelBox(anchor, { width: size.width * share, height: size.height });
        if (fits(box, own, true)) {
          taken.push(box);
          labels.set(node, { anchor, box, large, compact });
          return;
        }
      }
    }
  };

  nodes.filter((node) => node.selected).forEach(place);
  const kept = captions.map((caption) => {
    if (!fits(caption, null, false)) return false;
    taken.push(caption);
    return true;
  });
  nodes.filter((node) => !node.selected).forEach(place);

  const placed = nodes.map((wished) => {
    const node: PlacedNode & { wish?: Unlabelled["wish"] } = {
      ...wished,
      label: labels.get(wished) ?? null,
    };
    delete node.wish;
    return node;
  });
  return { nodes: placed, captions: kept };
}
