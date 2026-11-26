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
 * Gives each node its label where it finds room (handoff, «Requisiti che le
 * tavole non mostrano»: no labels over each other, for any number of
 * nodes): first the selected node, then in the order of `nodes`. A label
 * goes only inside the box, over no other label, no text of the map
 * (`fixed`) and no node but its own; the others stay unnamed on the map,
 * named in the index and to the screen readers. The selected one always
 * keeps its label, over the nodes if it must.
 */
export function placeLabels(
  nodes: readonly Unlabelled[],
  fixed: readonly Rect[],
  discs: readonly Circle[],
  width: number,
  height: number,
): PlacedNode[] {
  const taken: Rect[] = [...fixed];
  const covers = nodes.map(coverOf);
  const labels = new Map<Unlabelled, PlacedLabel>();
  const order = [...nodes].sort((a, b) => Number(b.selected) - Number(a.selected));

  for (const node of order) {
    if (!node.wish) continue;
    const { anchor, large } = node.wish;
    const size = textSize(
      node.node.name,
      large ? MAP.selectedFontPx : MAP.labelFontPx,
      large,
      MAP.labelMaxPx,
    );
    let box = labelBox(anchor, size);
    if (node.selected) {
      // Inside the box, sideways if it must.
      box = { ...box, x: Math.max(0, Math.min(width - box.width, box.x)) };
    } else if (!rectInside(box, width, height)) continue;
    const own = coverOf(node);
    const hitsNode = covers.some(
      (cover) => !(cover.x === own.x && cover.y === own.y) && rectHitsCircle(box, cover),
    );
    const hitsDisc = discs.some((disc) => rectHitsCircle(box, disc));
    const hitsText = taken.some((other) => rectsOverlap(box, other));
    if (hitsText || (!node.selected && (hitsNode || hitsDisc))) continue;
    taken.push(box);
    labels.set(node, { anchor, box, large });
  }
  return nodes.map((wished) => {
    const node: PlacedNode & { wish?: Unlabelled["wish"] } = {
      ...wished,
      label: labels.get(wished) ?? null,
    };
    delete node.wish;
    return node;
  });
}
