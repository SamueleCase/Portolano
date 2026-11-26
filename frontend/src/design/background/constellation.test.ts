import { describe, expect, it } from "vitest";

import {
  type ConstellationPoint,
  createPoints,
  drawConstellation,
  movePoints,
  seededRandom,
} from "./constellation";

/** The lines a drawing strokes, with their width and color. */
function recordLines(cursor?: { x: number; y: number }) {
  const lines: Array<{ from: number[]; to: number[]; width: number; style: string }> = [];
  let from: number[] = [];
  let to: number[] = [];
  const context = {
    lineWidth: 1,
    strokeStyle: "",
    fillStyle: "",
    clearRect: () => undefined,
    beginPath: () => undefined,
    arc: () => undefined,
    fill: () => undefined,
    moveTo: (x: number, y: number) => {
      from = [x, y];
    },
    lineTo: (x: number, y: number) => {
      to = [x, y];
    },
    stroke() {
      lines.push({ from, to, width: this.lineWidth, style: this.strokeStyle });
    },
  };
  // Two points 100 px apart; the cursor is near the first only.
  const points: ConstellationPoint[] = [
    { x: 0.1, y: 0.5, vx: 0, vy: 0, big: false },
    { x: 0.2, y: 0.5, vx: 0, vy: 0, big: false },
  ];
  drawConstellation(
    // A recording stand-in for the few calls of the drawing.
    context as unknown as CanvasRenderingContext2D,
    points,
    1000,
    800,
    { alpha: 1, step: 0, time: 0 },
    cursor,
  );
  return lines.filter((line) => line.from.length > 0);
}

describe("constellation", () => {
  it("has 120 points with speeds within 13 px per second", () => {
    const points = createPoints(seededRandom(1));

    expect(points).toHaveLength(120);
    expect(points.every((point) => Math.abs(point.vx) <= 13 && Math.abs(point.vy) <= 13)).toBe(
      true,
    );
  });

  it("is the same sky for the same seed", () => {
    expect(createPoints(seededRandom(7))).toEqual(createPoints(seededRandom(7)));
  });

  it("wraps a point that leaves on one side back in from the other", () => {
    const points = [{ x: 0.99, y: 0.5, vx: 20, vy: 0, big: false }];

    movePoints(points, 1, 1000, 800);

    expect(points[0]?.x).toBeCloseTo(0.01, 5);
  });

  it("leaves the points still when the step is zero", () => {
    const points = createPoints(seededRandom(3));
    const before = structuredClone(points);

    movePoints(points, 0, 1280, 800);

    expect(points).toEqual(before);
  });

  it("links the cursor to the points within 170 px with a line of 1.4 px", () => {
    const lines = recordLines({ x: 0, y: 400 });

    const toCursor = lines.filter((line) => line.from[0] === 0 && line.from[1] === 400);
    expect(toCursor).toHaveLength(1);
    expect(toCursor[0]).toMatchObject({ to: [100, 400], width: 1.4 });
  });

  it("makes the link of the cursor more opaque the nearer the point, up to 0.8", () => {
    const [link] = recordLines({ x: 100, y: 400 + 85 }).filter((line) => line.width === 1.4);

    // Half the distance of 170 px: three quarters of 0.8 on the squares.
    const alpha = Number(link?.style.match(/,([\d.]+)\)$/)?.[1]);
    expect(alpha).toBeCloseTo(0.6, 5);
  });

  it("draws no link to the cursor without one", () => {
    expect(recordLines().every((line) => line.width === 1)).toBe(true);
  });
});
