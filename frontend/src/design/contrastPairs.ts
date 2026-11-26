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
  // The index (handoff, «Riga dell'indice»): the number in the accent on the
  // card of the menu, accent-200 on the selection like every text of the
  // selected row; the hover is a ring of sage, the fill unchanged.
  ...on("numero dell'indice", "text", "--color-accent-text", ["menu"]),
  ...on("anello dell'hover dell'indice", "control", "--color-accent-2", ["menu", "selection"]),
  // The orbit map (handoff, «La carta a orbite») lies on the ground: its
  // nodes in the colours of their kinds, the selected one in the accent, its
  // lines; the name of a selected folder in accent-200 on the disc of the
  // centre. The dotted orbits and the circles of the systems are decoration:
  // a system is named by its text.
  ...on("nodo SSH della carta", "control", "--color-node-ssh", ["ground"]),
  ...on("nodo RDP della carta", "control", "--color-node-rdp", ["ground"]),
  ...on("nodo credenziale della carta", "control", "--color-node-credential", ["ground"]),
  ...on("nodo cartella della carta", "control", "--color-node-folder", ["ground"]),
  ...on("nodo scelto e rotta della carta", "control", "--color-accent", ["ground"]),
  ...on("linee salvia della carta", "control", "--color-accent-2", ["ground"]),
  ...on("linea verso la scheda", "control", "--color-map-link", ["ground"]),
  ...on("nome della cartella scelta al centro", "text", "--color-text-selected", ["surface"]),
];

/** A pair under the WCAG minimum, drawn by a component not restyled yet. */
export interface KnownContrastDefect extends ContrastPair {
  /** The phase of the restyle (`docs/ui/restyle/PIANO.md`) that removes it. */
  fixedBy: string;
}

function defect(
  usage: string,
  kind: ContrastKind,
  foreground: TokenName,
  surfaceNames: readonly SurfaceName[],
  fixedBy: string,
): KnownContrastDefect[] {
  return on(usage, kind, foreground, surfaceNames).map((pair) => ({ ...pair, fixedBy }));
}

/**
 * The pairs some components not restyled yet still draw on the hover and the
 * selection of the «notte» theme, under AA (SPEC-UI §1.6): the theme writes
 * only the neutral texts and accent-200 there. The index and the tabs of
 * phase 3 no longer draw any of them (the states of the rows are in
 * neutral-200 or accent-200, the rows have no icons, the tab in front is on
 * the surface); what is left is elsewhere. They are tracked, not dropped:
 * `contrast.test.ts` expects them to fail, so the test turns red as soon as
 * one is fixed and has to move among the pairs.
 */
export const knownContrastDefects: readonly KnownContrastDefect[] = [
  ...defect(
    "testo attenuato (NodePicker .host sulla riga scelta)",
    "text",
    "--color-text-muted",
    ["selection"],
    "fase 6: editor",
  ),
  ...defect(
    "testo d'errore sull'hover (Button .dangerText:hover, «Elimina»)",
    "text",
    "--color-error-text",
    ["hover"],
    "fase 5: dettaglio",
  ),
  ...defect(
    "icona non supportato (NodeTypeIcon nelle righe del NodePicker)",
    "control",
    "--color-node-unsupported",
    ["selection", "hover"],
    "fase 6: editor",
  ),
];
