import { MAP, MOTION } from "../../design/tokens";
import { texts } from "../../i18n/it";
import {
  type Circle,
  curveCandidates,
  levelSegment,
  pathOf,
  type Point,
  pointOn,
  type Rect,
  samplesOf,
  type Segment,
  textSize,
} from "./geometry";
import type { PlacedLine } from "./layoutTypes";
import type { MapAnchor, SceneLine } from "./sceneTypes";

/** Where a node, a system or the centre is; `clip`: the lines stop at its edge. */
export interface Place extends Circle {
  clip: boolean;
}

/** What a line must not cross: a node, a system, the centre, by id. */
export interface Obstacle extends Circle {
  id: string;
}

/** The order of the lines of a kind, for their delays (2a: route, credential, card). */
const LINE_ORDER = { route: 0, folderCredential: 0, usage: 0, credential: 1, card: 2, extra: 0 };

/** The words beside the lines of the usages (S10), those of the detail. */
const CAPTIONS = texts.details.usage;

interface End extends Point {
  id: string | null;
  r: number;
  level: boolean;
}

/** `end` moved to the edge of its circle, toward `other`, when it is clipped. */
function clipped(end: End, other: Point): Point {
  if (end.r === 0) return end;
  const length = Math.hypot(other.x - end.x, other.y - end.y) || 1;
  return {
    x: end.x + ((other.x - end.x) / length) * end.r,
    y: end.y + ((other.y - end.y) / length) * end.r,
  };
}

/** How many of `obstacles` the segments cross, keeping `clearance` from each. */
function crossings(segments: readonly Segment[], obstacles: readonly Obstacle[], clearance: number) {
  const points = segments.flatMap((segment) => samplesOf(segment));
  return obstacles.filter((obstacle) =>
    points.some(
      (point) => Math.hypot(point.x - obstacle.x, point.y - obstacle.y) < obstacle.r + clearance,
    ),
  ).length;
}

export interface LinesInput {
  lines: readonly SceneLine[];
  places: ReadonlyMap<string, Place>;
  obstacles: readonly Obstacle[];
  centre: Point;
  /** How far from the centre a flat line may go round it, above or below. */
  detour: number;
  width: number;
  height: number;
}

/**
 * The lines through their anchors, bent like the routes of the tables, each
 * segment the first of its candidates that crosses no node, system or centre
 * but its own ends (the most direct of the least crossing otherwise); with
 * the points they pass through, which the labels keep clear of, and the
 * caption of a usage at the middle of its last segment.
 */
export function placeLines(input: LinesInput) {
  const { lines, places, obstacles, centre, detour, width, height } = input;
  const counts = new Map<string, number>();
  const passed: Circle[] = [];
  const clearance = MAP.lineClearancePx;

  const endOf = (stop: MapAnchor, next: MapAnchor | undefined): End | undefined => {
    switch (stop.kind) {
      case "node": {
        const place = places.get(stop.id);
        return place && { ...place, id: stop.id, r: place.clip ? place.r : 0, level: false };
      }
      case "you": {
        // «tu» comes from the left, level with the stop after it.
        const after = next?.kind === "node" ? places.get(next.id) : undefined;
        return { x: 0, y: after?.y ?? centre.y, id: null, r: 0, level: true };
      }
      case "card":
        return {
          x: width + MAP.cardLinkGapPx,
          y: height * MAP.cardLinkY,
          id: null,
          r: 0,
          level: true,
        };
      case "edge":
        return {
          x: stop.side === "left" ? 0 : width,
          y: stop.at * height,
          id: null,
          r: 0,
          level: true,
        };
    }
  };

  const segmentsBetween = (a: End, b: End): Segment[] => {
    const from = clipped(a, b);
    const to = clipped(b, a);
    // The obstacles of the ends, and those that hold an end (a dot on its system), are not crossed.
    const others = obstacles.filter(
      (obstacle) =>
        obstacle.id !== a.id &&
        obstacle.id !== b.id &&
        Math.hypot(a.x - obstacle.x, a.y - obstacle.y) > obstacle.r &&
        Math.hypot(b.x - obstacle.x, b.y - obstacle.y) > obstacle.r,
    );
    let candidates: Segment[][];
    if (a.level || b.level) {
      // A flat line goes round the centre, above or below, if it must.
      const detours = [-1, 1].map((side) => {
        const by = { x: centre.x, y: centre.y + side * detour };
        return a.level
          ? [levelSegment(from, by), curveCandidates(by, to, centre)[0] as Segment]
          : [curveCandidates(from, by, centre)[0] as Segment, levelSegment(by, to)];
      });
      candidates = [[levelSegment(from, to)], ...detours];
    } else {
      candidates = curveCandidates(from, to, centre).map((segment) => [segment]);
    }
    let best = candidates[0] ?? [];
    let fewest = Number.POSITIVE_INFINITY;
    for (const candidate of candidates) {
      const crossed = crossings(candidate, others, clearance);
      if (crossed < fewest) {
        best = candidate;
        fewest = crossed;
      }
      if (crossed === 0) break;
    }
    return best;
  };

  const placed = lines.flatMap((line): PlacedLine[] => {
    const ends = line.stops.flatMap((stop, position) => endOf(stop, line.stops[position + 1]) ?? []);
    if (ends.length < 2) return [];
    const segments = ends.slice(1).flatMap((to, position) => {
      const from = ends[position];
      return from ? segmentsBetween(from, to) : [];
    });
    segments.forEach((segment) => {
      samplesOf(segment).forEach((point) => passed.push({ ...point, r: clearance }));
    });
    const seen = counts.get(line.kind) ?? 0;
    counts.set(line.kind, seen + 1);
    const order = LINE_ORDER[line.kind] + seen;
    return [
      {
        key: line.key,
        kind: line.kind,
        d: pathOf(segments),
        tone: line.tone,
        dashed: line.dashed ?? false,
        order,
        delay: Math.min(
          MOTION.drawOwnDelayMaxMs,
          MOTION.mapLineDelayMs + order * MOTION.mapLineStepMs,
        ),
        caption: line.caption ? captionOf(CAPTIONS[line.caption], segments.at(-1)) : null,
      },
    ];
  });
  return { lines: placed, passed };
}

/** The caption of a line, beside the middle of `segment`, on the side its bend leaves free. */
function captionOf(text: string, segment: Segment | undefined): { text: string; box: Rect } | null {
  if (!segment) return null;
  const middle = pointOn(segment, 0.5);
  const size = textSize(text, MAP.countFontPx, false, MAP.labelMaxPx);
  const rightward = segment.to.x >= segment.from.x;
  return {
    text,
    box: {
      x: rightward ? middle.x + MAP.lineCaptionGapPx : middle.x - MAP.lineCaptionGapPx - size.width,
      y: middle.y + MAP.lineCaptionGapPx,
      width: size.width,
      height: size.height,
    },
  };
}
