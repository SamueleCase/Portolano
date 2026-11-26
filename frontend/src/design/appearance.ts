/** The density of the interface (ambiguity 8). */
export type Density = "normal" | "compact";

/**
 * The level of motion (DEC-051.11): `full` is «Scenografico», `reduced` is
 * «Fermo». «Sobrio» of the handoff is not implemented: it would need a new
 * preference.
 */
export type MotionLevel = "full" | "reduced";

/** Applies the density to the root element: the token stylesheet reads `data-density`. */
export function applyDensity(root: HTMLElement, density: Density): void {
  root.dataset["density"] = density;
}

/**
 * Applies the level of motion to the root element as `data-motion`, which
 * the token stylesheet and the components read (see `tokens.ts`). It is
 * always written, so that the system setting stops applying on its own.
 */
export function applyMotionLevel(root: HTMLElement, level: MotionLevel): void {
  root.dataset["motion"] = level;
}
