import { describe, expect, it } from "vitest";

import { applyAppearance } from "./appearance";
import { composite, parseColor, type Rgba } from "./contrast";
import { applyTokens, type TokenName, tokens, tokenStylesheet } from "./tokens";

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

  it("turn movements into fades of 120 ms with the preference or the system setting", () => {
    const sheet = tokenStylesheet();

    expect(sheet).toMatch(/:root\[data-motion="reduced"\]\{--duration-fast:120ms;/);
    expect(sheet).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\{:root\{--duration-fast:120ms;/,
    );
  });

  it("are installed once in the document", () => {
    applyTokens(document.documentElement);
    applyTokens(document.documentElement);

    expect(document.querySelectorAll("style#portolano-tokens")).toHaveLength(1);
  });
});

describe("applyAppearance", () => {
  it("marks the root with the density and reduced motion", () => {
    const root = document.createElement("div");

    applyAppearance(root, { density: "compact", reduceMotion: true });

    expect(root.dataset).toMatchObject({ density: "compact", motion: "reduced" });
  });

  it("removes the reduced motion mark when the preference is off", () => {
    const root = document.createElement("div");
    applyAppearance(root, { density: "normal", reduceMotion: true });

    applyAppearance(root, { density: "normal", reduceMotion: false });

    expect(root.dataset["motion"]).toBeUndefined();
  });
});
