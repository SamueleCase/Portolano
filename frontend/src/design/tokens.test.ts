import { describe, expect, it } from "vitest";

import { applyDensity, applyMotionLevel } from "./appearance";
import { composite, parseColor, type Rgba } from "./contrast";
import {
  applyTokens,
  MOTION,
  reducedMotionTokens,
  type TokenName,
  tokens,
  tokenStylesheet,
} from "./tokens";

function channels(color: Rgba): number[] {
  return [color.red, color.green, color.blue].map(Math.round);
}

describe("tokens", () => {
  it.each<[TokenName, TokenName]>([
    ["--color-bg", "--color-neutral-900"],
    ["--color-surface", "--color-neutral-800"],
    ["--color-text-primary", "--color-neutral-100"],
    ["--color-text-secondary", "--color-neutral-200"],
    ["--color-text-muted", "--color-neutral-300"],
    ["--color-accent", "--color-accent-400"],
    ["--color-accent-2", "--color-accent-2-400"],
    ["--color-active", "--color-neutral-700"],
    ["--color-text-selected", "--color-accent-200"],
  ])("map %s on the step %s of the «notte» theme", (role, step) => {
    expect(tokens[role]).toBe(tokens[step]);
  });

  it("precompute the terminal as the ground at 55% on black", () => {
    // `color-mix(in srgb, #2e2b25 55%, black)` in the tables.
    const mixed = composite(["#000000", "rgba(46,43,37,.55)"]);

    expect(channels(parseColor(tokens["--color-terminal"]))).toEqual(channels(mixed));
  });

  it("precompute the hover as the text at 7% on the surface", () => {
    const mixed = composite([tokens["--color-surface"], "rgba(249,244,237,.07)"]);

    expect(channels(parseColor(tokens["--color-hover"]))).toEqual(channels(mixed));
  });

  it("round cards and dialogs with the frame of Organic, 28 px × 1.15", () => {
    const sheet = tokenStylesheet();

    expect(sheet).toContain("--radius-lg:28px;");
    expect(sheet).toContain("--radius-xl:calc(var(--radius-lg) * 1.15);");
    expect(sheet).toContain("--radius-surface:var(--radius-xl);");
  });

  it("shrink rows and text in the compact density (ambiguity 8)", () => {
    expect(tokenStylesheet()).toContain(
      ':root[data-density="compact"]{--size-row:26px;--font-size-base:12.5px;}',
    );
  });

  it("time the motion of the restyle as the handoff", () => {
    expect(tokens).toMatchObject({
      "--ease-out": "cubic-bezier(0.2,0.8,0.2,1)",
      "--duration-entrance": "850ms",
      "--delay-entrance": "250ms",
      "--delay-entrance-step": "80ms",
      "--motion-entrance-distance": "24px",
      "--duration-draw": "1500ms",
      "--delay-draw": "450ms",
      "--duration-magnet": "250ms",
      "--duration-orbit-short": "60s",
      "--duration-orbit-long": "150s",
    });
    expect([MOTION.magnetReachPx, MOTION.magnetPullX, MOTION.magnetPullY]).toEqual([
      36, 0.16, 0.28,
    ]);
  });

  it("stop every movement with the level «Fermo» (DEC-051.11)", () => {
    expect(reducedMotionTokens).toMatchObject({
      "--duration-fast": "0ms",
      "--duration-base": "0ms",
      "--duration-slow": "0ms",
      "--duration-entrance": "0ms",
      "--duration-draw": "0ms",
      "--motion-delay-scale": "0",
      "--motion-orbit-state": "paused",
      "--motion-enter-offset": "0px",
      "--motion-panel-offset": "0px",
    });
  });

  it("apply «Fermo» from the level on the root", () => {
    expect(tokenStylesheet()).toMatch(/:root\[data-motion="reduced"\]\{--duration-fast:0ms;/);
  });

  it("apply «Fermo» from the system setting until the level is on the root", () => {
    expect(tokenStylesheet()).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\{:root:not\(\[data-motion\]\)\{--duration-fast:0ms;/,
    );
  });

  it("are installed once in the document", () => {
    applyTokens(document.documentElement);
    applyTokens(document.documentElement);

    expect(document.querySelectorAll("style#portolano-tokens")).toHaveLength(1);
  });
});

describe("appearance", () => {
  it("marks the root with the density", () => {
    const root = document.createElement("div");

    applyDensity(root, "compact");

    expect(root.dataset["density"]).toBe("compact");
  });

  it("marks the root with the level of motion, «Scenografico» included", () => {
    const root = document.createElement("div");
    applyMotionLevel(root, "reduced");

    applyMotionLevel(root, "full");

    expect(root.dataset["motion"]).toBe("full");
  });
});
