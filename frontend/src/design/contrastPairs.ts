import type { TokenName } from "./tokens";

/** What a pair has to reach (SPEC-UI §1.6). */
export type ContrastKind = "text" | "control";

/** The WCAG minimum of each kind: 4.5:1 for text, 3:1 for control outlines. */
export const contrastMinimum: Record<ContrastKind, number> = { text: 4.5, control: 3 };

/** A foreground the interface draws on a surface. */
export interface ContrastPair {
  usage: string;
  kind: ContrastKind;
  /** The layers of the foreground, from the bottom up, drawn on `surface`. */
  foreground: readonly TokenName[];
  /** The surface, from the opaque bottom layer up. */
  surface: readonly TokenName[];
}

/**
 * The surfaces of the window on the «notte» theme, from the opaque bottom up.
 * The menu is translucent over the constellation, whose lines and points are
 * lighter than the ground: it is checked as the full surface, the lightest
 * it can get under the blur.
 */
export const surfaces = {
  ground: ["--color-bg"],
  surface: ["--color-surface"],
  menu: ["--color-surface"],
  dialog: ["--color-glass-modal"],
  popover: ["--color-popover"],
  field: ["--color-surface", "--color-field"],
  hover: ["--color-hover"],
  selection: ["--color-active"],
  terminal: ["--color-terminal"],
  accent: ["--color-accent"],
  accentHover: ["--color-accent-hover"],
  error: ["--color-error"],
  errorHover: ["--color-error-hover"],
  toggleOn: ["--color-toggle-track-on"],
  toggleOff: ["--color-toggle-track-off"],
  // The fills of the tags (and of the done step), the light steps of the ramps.
  tagAccent: ["--color-accent-100"],
  tagAccent2: ["--color-accent-2-100"],
  tagNeutral: ["--color-neutral-100"],
} as const satisfies Record<string, readonly TokenName[]>;

type SurfaceName = keyof typeof surfaces;

function on(
  usage: string,
  kind: ContrastKind,
  foreground: TokenName | readonly TokenName[],
  surfaceNames: readonly SurfaceName[],
): ContrastPair[] {
  const layers = typeof foreground === "string" ? [foreground] : foreground;
  return surfaceNames.map((surface) => ({
    usage: `${usage} su ${surface}`,
    kind,
    foreground: layers,
    surface: surfaces[surface],
  }));
}

/** Where any text of the theme can sit. */
const textSurfaces: readonly SurfaceName[] = [
  "ground",
  "surface",
  "menu",
  "dialog",
  "popover",
  "field",
  "terminal",
];

/**
 * A hovered row lights up the surface: only the neutral texts stay on it.
 * The selected entry is neutral-700, where the theme writes in accent-200 or
 * the primary text (handoff, «Usi ricorrenti»).
 */
const neutralTextSurfaces: readonly SurfaceName[] = [...textSurfaces, "hover"];

/** Every foreground/surface pair of the theme. */
export const contrastPairs: readonly ContrastPair[] = [
  ...on("testo principale", "text", "--color-text-primary", [...neutralTextSurfaces, "selection"]),
  ...on("testo secondario", "text", "--color-text-secondary", [
    ...neutralTextSurfaces,
    "selection",
  ]),
  ...on(
    "testo attenuato, etichette e segnaposto",
    "text",
    "--color-text-muted",
    neutralTextSurfaces,
  ),
  ...on("testo della voce selezionata", "text", "--color-text-selected", ["selection"]),
  ...on("testo d'accento e link", "text", "--color-accent-text", textSurfaces),
  ...on("testo su accento", "text", "--color-text-on-accent", ["accent", "accentHover"]),
  ...on("testo d'errore", "text", "--color-error-text", textSurfaces),
  ...on("testo sul bottone distruttivo", "text", "--color-text-on-error", ["error", "errorHover"]),
  ...on("avviso", "text", "--color-warn", textSurfaces),
  ...on("successo", "text", "--color-ok", textSurfaces),
  ...on("nota", "text", "--color-info", textSurfaces),
  ...on("testo non supportato", "text", "--color-text-unsupported", ["menu", "hover"]),
  ...on("bordo dei campi", "control", ["--color-field", "--color-border-control"], ["surface"]),
  ...on("binario dell'interruttore spento", "control", "--color-toggle-track-off", [
    "surface",
    "menu",
    "dialog",
  ]),
  ...on("pomello dell'interruttore spento", "control", "--color-toggle-knob-off", ["toggleOff"]),
  ...on("binario dell'interruttore acceso", "control", "--color-toggle-track-on", [
    "surface",
    "menu",
    "dialog",
  ]),
  ...on("pomello dell'interruttore acceso", "control", "--color-toggle-knob-on", ["toggleOn"]),
  ...on("anello del fuoco", "control", "--color-accent", [
    "ground",
    "surface",
    "field",
    "selection",
  ]),
  ...on("icona non supportato", "control", "--color-node-unsupported", ["menu", "field"]),
  ...on("numero e trattino d'etichetta in salvia", "text", "--color-accent-2", textSurfaces),
  ...on("tag d'accento", "text", "--color-accent-800", ["tagAccent"]),
  ...on("tag salvia e passo completato", "text", "--color-accent-2-800", ["tagAccent2"]),
  ...on("tag neutro", "text", "--color-neutral-800", ["tagNeutral"]),
];

/** A pair under the WCAG minimum, drawn by a component not restyled yet. */
export interface KnownContrastDefect extends ContrastPair {
  /** The phase of the restyle (`docs/ui/restyle/PIANO.md`) that removes it. */
  fixedBy: string;
}

const INDEX_AND_TABS = "fase 3: indice e schede";

function defect(
  usage: string,
  kind: ContrastKind,
  foreground: TokenName,
  surfaceNames: readonly SurfaceName[],
): KnownContrastDefect[] {
  return on(usage, kind, foreground, surfaceNames).map((pair) => ({
    ...pair,
    fixedBy: INDEX_AND_TABS,
  }));
}

/**
 * The pairs today's rows and tabs still draw on the hover and the selection
 * of the «notte» theme, under AA (SPEC-UI §1.6): the theme writes only the
 * neutral texts and accent-200 there, and the components that put the muted
 * text, the states and the unsupported icon on them are redone in phase 3.
 * They are tracked, not dropped: `contrast.test.ts` expects them to fail, so
 * the test turns red as soon as one is fixed and has to move among the pairs.
 */
export const knownContrastDefects: readonly KnownContrastDefect[] = [
  ...defect(
    "testo attenuato (TreeRow .meta, Tabs .kind/.close selezionate)",
    "text",
    "--color-text-muted",
    ["selection"],
  ),
  ...defect("successo (TreeRow .metaOk)", "text", "--color-ok", ["selection", "hover"]),
  ...defect("avviso (TreeRow .metaWarn)", "text", "--color-warn", ["selection", "hover"]),
  ...defect("testo d'errore nelle righe", "text", "--color-error-text", ["selection", "hover"]),
  ...defect("icona non supportato nelle righe", "control", "--color-node-unsupported", [
    "selection",
    "hover",
  ]),
];
