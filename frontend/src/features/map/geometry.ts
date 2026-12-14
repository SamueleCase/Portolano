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
  const point = at(centre, r + (side === "middle" ? MAP.labelMiddleGapPx : 0), degrees);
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

/** A cubic Bézier segment. */
export interface Segment {
  from: Point;
  c1: Point;
  c2: Point;
  to: Point;
}

/** The segment from `from` to `to` with its control points pulled `bend` along `normal`. */
function bent(from: Point, to: Point, normal: Point, bend: number): Segment {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return {
    from,
    c1: { x: from.x + dx / 3 + normal.x * bend, y: from.y + dy / 3 + normal.y * bend },
    c2: { x: from.x + (2 * dx) / 3 + normal.x * bend, y: from.y + (2 * dy) / 3 + normal.y * bend },
    to,
  };
}

/** A segment that leaves and arrives flat (an edge, the detail card). */
export function levelSegment(from: Point, to: Point): Segment {
  const pull = (to.x - from.x) * MAP.levelPull;
  return { from, c1: { x: from.x + pull, y: from.y }, c2: { x: to.x - pull, y: to.y }, to };
}

/**
 * The curves from `from` to `to`, the preferred first (the routes of the
 * tables): bent away from `centre`, then more and more on either side, for
 * the caller to take the first that crosses nothing. With an end on the
 * centre there is no «away»: both sides come in turn.
 */
export function curveCandidates(from: Point, to: Point, centre: Point): Segment[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const normal = { x: -dy / length, y: dx / length };
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const outward = normal.x * (middle.x - centre.x) + normal.y * (middle.y - centre.y);
  const sign = outward < 0 ? -1 : 1;
  const bend = Math.min(MAP.curveBendMaxPx, MAP.curveBend * length);
  return MAP.curveRetries.flatMap((factor) => [
    bent(from, to, normal, sign * bend * factor),
    bent(from, to, normal, -sign * bend * factor),
  ]);
}

/** The point of `segment` at `t`, 0–1. */
export function pointOn(segment: Segment, t: number): Point {
  const u = 1 - t;
  const { from, c1, c2, to } = segment;
  return {
    x: u * u * u * from.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * to.x,
    y: u * u * u * from.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * to.y,
  };
}

/** Points along `segment`, ends included, about 6 px apart, to test what it crosses. */
export function samplesOf(segment: Segment): Point[] {
  const { from, c1, c2, to } = segment;
  const rough =
    Math.hypot(c1.x - from.x, c1.y - from.y) +
    Math.hypot(c2.x - c1.x, c2.y - c1.y) +
    Math.hypot(to.x - c2.x, to.y - c2.y);
  const count = Math.max(8, Math.ceil(rough / 6));
  return Array.from({ length: count + 1 }, (_, step) => pointOn(segment, step / count));
}

/** The SVG path through `segments`, end to end. */
export function pathOf(segments: readonly Segment[]): string {
  const first = segments[0];
  if (!first) return "";
  return [
    `M${short(first.from.x)} ${short(first.from.y)}`,
    ...segments.map(
      ({ c1, c2, to }) =>
        `C ${short(c1.x)} ${short(c1.y)}, ${short(c2.x)} ${short(c2.y)}, ${short(to.x)} ${short(to.y)}`,
    ),
  ].join(" ");
}
