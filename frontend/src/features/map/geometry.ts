import { visibleText } from "../../components/visibleText";
import { MAP } from "../../design/tokens";

export interface Point {
  x: number;
  y: number;
}

/** A box, in the CSS pixels of the map. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Circle extends Point {
  r: number;
}

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The point at `r` from `centre`, at `degrees` clockwise from the right (as SVG turns). */
export function at(centre: Point, r: number, degrees: number): Point {
  return {
    x: centre.x + r * Math.cos(radians(degrees)),
    y: centre.y + r * Math.sin(radians(degrees)),
  };
}

/** How a label hangs from its point: from which side, and above, beside or under it. */
export interface LabelAnchor extends Point {
  side: "start" | "end" | "middle";
  /** `above`/`below` only for the large label of the selected node. */
  rise: "above" | "beside" | "below";
}

/**
 * Where the label of a node at `degrees` around `centre` hangs, `r` from the
 * centre (the function `label` of the tables): on the right of the nodes
 * that point right, on the left of those that point left, centred and a
 * little further out over and under the circle. The large label goes above
 * a node on the upper half, under one on the lower half.
 */
export function labelAnchor(
  centre: Point,
  r: number,
  degrees: number,
  large: boolean,
): LabelAnchor {
  const cos = Math.cos(radians(degrees));
  const sin = Math.sin(radians(degrees));
  const side = cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle";
  const point = at(centre, r + (side === "middle" ? 9 : 0), degrees);
  const rise = large ? (sin < 0 ? "above" : "below") : "beside";
  return { ...point, side, rise };
}

/**
 * The room a text takes, a little more than it needs (`MAP.*CharEm`), cut
 * to `max`: the stylesheet cuts the text to the same width.
 */
export function textSize(text: string, fontPx: number, heading: boolean, max: number) {
  const characters = [...visibleText(text)].length;
  const em = heading ? MAP.headingCharEm : MAP.bodyCharEm;
  return { width: Math.min(max, characters * fontPx * em), height: fontPx * MAP.lineEm };
}

/** The box of a label of `size` hanging from `anchor`. */
export function labelBox(anchor: LabelAnchor, size: { width: number; height: number }): Rect {
  const x =
    anchor.side === "start"
      ? anchor.x
      : anchor.side === "end"
        ? anchor.x - size.width
        : anchor.x - size.width / 2;
  const y =
    anchor.rise === "above"
      ? anchor.y - size.height
      : anchor.rise === "below"
        ? anchor.y
        : anchor.y - size.height / 2;
  return { x, y, width: size.width, height: size.height };
}

/** Whether two boxes overlap (touching edges do not). */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Whether a box and a circle overlap. */
export function rectHitsCircle(rect: Rect, circle: Circle): boolean {
  const nearestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  return (nearestX - circle.x) ** 2 + (nearestY - circle.y) ** 2 < circle.r ** 2;
}

/** Whether two circles overlap. */
export function circlesOverlap(a: Circle, b: Circle): boolean {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r) ** 2;
}

/** Whether `rect` lies inside a box `width` × `height` from the origin. */
export function rectInside(rect: Rect, width: number, height: number): boolean {
  return (
    rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width && rect.y + rect.height <= height
  );
}

/** A number written short in a path: the browser needs no more. */
function short(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/**
 * The curve from `from` to `to`, bent away from `centre`, as the routes of
 * the tables; `level` ends (an edge, the card) leave and arrive flat.
 */
export function curve(from: Point, to: Point, centre: Point, level: boolean): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (level) {
    const pull = dx * 0.45;
    return `C ${short(from.x + pull)} ${short(from.y)}, ${short(to.x - pull)} ${short(to.y)}, ${short(to.x)} ${short(to.y)}`;
  }
  const length = Math.hypot(dx, dy) || 1;
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  let normal = { x: -dy / length, y: dx / length };
  // Bend outward: away from the centre of the map.
  if (normal.x * (middle.x - centre.x) + normal.y * (middle.y - centre.y) < 0) {
    normal = { x: -normal.x, y: -normal.y };
  }
  const bend = Math.min(MAP.curveBendMaxPx, MAP.curveBend * length);
  const first = { x: from.x + dx / 3 + normal.x * bend, y: from.y + dy / 3 + normal.y * bend };
  const second = {
    x: from.x + (2 * dx) / 3 + normal.x * bend,
    y: from.y + (2 * dy) / 3 + normal.y * bend,
  };
  return `C ${short(first.x)} ${short(first.y)}, ${short(second.x)} ${short(second.y)}, ${short(to.x)} ${short(to.y)}`;
}

/** The start of a path at `point`. */
export function moveTo(point: Point): string {
  return `M${short(point.x)} ${short(point.y)}`;
}
