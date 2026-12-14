/** A tooltip appears after this long (inventario §4.14). */
export const TOOLTIP_DELAY_MS = 500;

/**
 * The motion of the restyle (handoff, «Movimento»), as numbers for the code
 * that times or measures it; the stylesheet gets the same values below.
 */
export const MOTION = {
  /** The common curve, `cubic-bezier(.2,.8,.2,1)`. */
  ease: [0.2, 0.8, 0.2, 1],
  /** Entrance in sequence: 850 ms, 24 px, after 250 ms + index × 80 ms. */
  entranceMs: 850,
  entranceDelayMs: 250,
  entranceStepMs: 80,
  entranceOffsetPx: 24,
  /** A line that draws itself: 1500 ms after 450 ms + its own delay (0–1500 ms). */
  drawMs: 1500,
  drawDelayMs: 450,
  drawOwnDelayMaxMs: 1500,
  /** The magnet: within 36 px of the edge, pulled by (dx × 0.16, dy × 0.28); back in 250 ms. */
  magnetReachPx: 36,
  magnetPullX: 0.16,
  magnetPullY: 0.28,
  magnetReturnMs: 250,
  /** Orbits: one turn in 60–150 s. */
  orbitShortS: 60,
  orbitMediumS: 100,
  orbitLongS: 150,
  /**
   * The inner orbit of the map turns in 70 s (2a); the dashed circle of the
   * first node of an empty document in 16 s (S9), that of a node not
   * supported in 18 s (S11).
   */
  orbitInnerS: 70,
  orbitPlaceholderS: 16,
  orbitUnsupportedS: 18,
  /** A dashed line does not draw itself: it fades in, in 600 ms. */
  fadeLineMs: 600,
  /** The lines of the map: the first after 300 ms (2a), each next one 400 ms later. */
  mapLineDelayMs: 300,
  mapLineStepMs: 400,
  /** The line to the place of the first node of an empty document, after 600 ms (S9). */
  placeholderLineDelayMs: 600,
  /**
   * The loading counter glides to each new value in this time. Not in the
   * handoff, whose counter loops on a fake progress: the real one comes in
   * a few steps (DEC-051.7), and a jump from 33 to 67 would not be a count.
   */
  countMs: 600,
} as const;

/**
 * The widths of the window where its body changes (DEC-051.9): under
 * `narrowBelowPx` the detail card narrows, under `singleBelowPx` the map
 * leaves and the detail takes the centre. Media queries cannot read custom
 * properties, so the window compares its width with these on each resize
 * (`app/windowLayout.ts`).
 */
export const WINDOW_LAYOUT = { narrowBelowPx: 1180, singleBelowPx: 1040 } as const;

/**
 * The indentation of the index past its second level (handoff, «Riga
 * dell'indice»: the third level 26 px in, the first two 12 px), for the drop
 * zones of the tree as for its stylesheet.
 */
export const INDEX_INDENT_PX = 14;

/**
 * The geometry of the orbit map (handoff, «La carta a orbite»), in the CSS
 * pixels of the tables. The layout (`features/map/layout.ts`) scales it on
 * the real box of the column; the texts keep their size. The stylesheet of
 * the map gets the strokes, fonts and opacities below as custom properties.
 */
export const MAP = {
  /** The simple case, «2a Finestra principale»: a box of 572 × 650, its centre at (286, 315). */
  simple: {
    box: { width: 572, height: 650 },
    centre: { x: 286, y: 315 },
    centreR: 50,
    innerR: 125,
    outerR: 220,
    nodeR: 11,
    /** The first node of the inner orbit, then evenly around (2a: −40°, every 90°). */
    innerStartDeg: -40,
    outerStartDeg: -110,
    /** The dots that ride the orbits: r 5 on the outer one, r 4 on the inner one. */
    outerRiderR: 5,
    innerRiderR: 4,
  },
  /** The case with subfolders, «3b Carta a sistemi»: a box of 632 × 652, its centre at (300, 326). */
  systems: {
    box: { width: 632, height: 652 },
    centre: { x: 300, y: 326 },
    centreR: 50,
    orbitR: 215,
    openD: 184,
    closedMinD: 78,
    closedMaxD: 98,
    openNodeD: 14,
    selectedNodeD: 30,
    closedNodeD: 10,
    /** The first system sits up on the right (3b: −35°), the others clockwise. */
    startDeg: -35,
    /** The nodes of the open system start on its left, those of a closed one on top. */
    openNodesStartDeg: 180,
    closedNodesStartDeg: -90,
    /** Room kept around a system or a node on the orbit, in the units of the table. */
    marginPx: 12,
    /** Its labels are 12 px, the selected one 18 px (3b). */
    labelFontPx: 12,
    selectedFontPx: 18,
  },
  /** The selected node: r 19 full accent, a halo of r 30; around a selected folder r 60 (S7). */
  selectedR: 19,
  haloR: 30,
  centreHaloR: 60,
  /** A selected credential: r 16, a halo of r 28 (S10). */
  selectedCredentialR: 16,
  credentialHaloR: 28,
  /** The node not supported (S11): a dashed circle of r 14 outside the orbits, a halo of r 27. */
  unsupportedR: 14,
  unsupportedHaloR: 27,
  /** The first one 60 px in from the top right corner, the next ones 40 px under it; at most 4. */
  unsupportedInsetPx: 60,
  unsupportedStepPx: 40,
  unsupportedMax: 4,
  /** The empty document (S9): the place of the first node, r 20, on the inner orbit at −40°. */
  placeholderR: 20,
  /** The arms of its «+», each 0.4 of its radius. */
  placeholderArm: 0.4,
  /** A label starts this far past the edge of its node; past the halo for the selected one. */
  labelGapPx: 7,
  selectedLabelGapPx: 8,
  /** A label centred over or under its node lies 9 px further out (the function `label` of 3b). */
  labelMiddleGapPx: 9,
  /** The caption of a line (S10, «ereditata»): 6 px off its middle. */
  lineCaptionGapPx: 6,
  /** Labels are cut with an ellipsis past this width. */
  labelMaxPx: 160,
  /** Font sizes of the labels and of the centre, for the room their text takes. */
  labelFontPx: 12.5,
  selectedFontPx: 19,
  centreFontPx: 20,
  /** The count of the document, at the centre in place of a name (S11). */
  rootFontPx: 17,
  systemOpenFontPx: 17,
  systemFontPx: 12.5,
  countFontPx: 11.5,
  /**
   * The width of a character over the size of the font, a little more than
   * the average of Figtree 600 and Caprasimo: a label never takes more room
   * than the layout gives it (the stylesheet cuts it to that width).
   */
  headingCharEm: 0.74,
  bodyCharEm: 0.68,
  lineEm: 1.25,
  /** The line to the detail card ends 18 px past the map, at 120/650 of its height (2a). */
  cardLinkGapPx: 18,
  cardLinkY: 120 / 650,
  /** How much a curve between two stops bends away from the centre: over its length, at most 70 px. */
  curveBend: 0.22,
  curveBendMaxPx: 70,
  /** A line that crosses a node bends more: these factors of its bend, on either side. */
  curveRetries: [1, 2, 3],
  /** A line with a flat end pulls its control points this share of its width. */
  levelPull: 0.45,
  /** The room kept between a line and a node or a label. */
  lineClearancePx: 4,
  /**
   * The legend, down on the left: 8 px in, 6 px up, 22 px a line, about 190
   * px wide; by systems on one line (3b), its entries 14 px apart, about 70
   * px each.
   */
  legendInsetX: 8,
  legendInsetY: 6,
  legendLinePx: 22,
  legendWidthPx: 190,
  legendEntryPx: 70,
  /** Over 16 direct elements the map shows only the centre and its count (DEC-051.4). */
  maxElements: 16,
  /** The map scales between these factors of the tables. */
  minScale: 0.55,
  maxScale: 2,
} as const;

/**
 * Design tokens as CSS custom properties (SPEC-UI §5.2), with the values of
 * the «notte» theme of Organic (restyle handoff, «Token»; DEC-051) under the
 * semantic names of today (ambiguity 1). The ramps are Organic's; every
 * semantic color is a step of a ramp, or a blend of two written out as
 * `#RRGGBB`/`rgba()` because `contrast.test.ts` and `terminalTheme.ts` read
 * the values as concrete colors. The pairs the interface uses are checked by
 * `contrast.test.ts`.
 *
 * This is the only place with literal colors and measures: stylesheets use
 * the custom properties.
 */
export const tokens = {
  // The ramps of Organic (`design/_ds/organic-…/styles.css`), on one shared
  // lightness scale: the same step of each ramp has the same visual value.
  "--color-neutral-100": "#F9F4ED",
  "--color-neutral-200": "#EEE7DB",
  "--color-neutral-300": "#DCD3C4",
  "--color-neutral-400": "#C0B6A5",
  "--color-neutral-500": "#A19786",
  "--color-neutral-600": "#82796A",
  "--color-neutral-700": "#645C50",
  "--color-neutral-800": "#474238",
  "--color-neutral-900": "#2E2B25",
  "--color-accent-100": "#FFF2EB",
  "--color-accent-200": "#FFE1D0",
  "--color-accent-300": "#FFC6A5",
  "--color-accent-400": "#F6A06B",
  "--color-accent-500": "#D67F48",
  "--color-accent-600": "#B2622D",
  "--color-accent-700": "#8C491A",
  "--color-accent-800": "#643312",
  "--color-accent-900": "#402310",
  "--color-accent-2-100": "#F0FAE1",
  "--color-accent-2-200": "#E1EECC",
  "--color-accent-2-300": "#CCDBB2",
  "--color-accent-2-400": "#AEBF92",
  "--color-accent-2-500": "#8FA073",
  "--color-accent-2-600": "#728157",
  "--color-accent-2-700": "#56633F",
  "--color-accent-2-800": "#3D472B",
  "--color-accent-2-900": "#272E1B",

  // Surfaces: the ground is neutral-900, cards and dialogs the full surface
  // neutral-800; the menu lets the constellation through (84%, blur 10 px).
  "--color-bg": "#2E2B25",
  "--color-surface": "#474238",
  "--color-glass-panel": "rgba(71,66,56,.84)",
  "--color-glass-modal": "#474238",
  "--color-popover": "#474238",
  // `color-mix(in srgb, #2e2b25 55%, black)`, the terminal and the command.
  "--color-terminal": "#191814",
  // `color-mix(in srgb, #f9f4ed 18%, transparent)`, Organic's divider.
  "--color-divider": "rgba(249,244,237,.18)",
  "--color-terminal-border": "rgba(249,244,237,.18)",
  "--color-border": "rgba(249,244,237,.18)",
  // Fields sit on the ground color, as in the editor of the tables.
  "--color-field": "#2E2B25",
  // The border of fields, selects and segmented controls: the divider is
  // 1.6:1 on the surface, under the 3:1 of WCAG 1.4.11; neutral-500 is 3.5:1.
  "--color-border-control": "#A19786",
  // `color-mix(in srgb, #f9f4ed 7%, #474238)`: Organic's hover on the surface.
  "--color-hover": "#534E45",
  // The selected entry of the menu: neutral-700, with `--color-text-selected`.
  "--color-active": "#645C50",
  // `color-mix(in srgb, var(--color-accent) 10%, transparent)`: the hover of
  // Organic's ghost button.
  "--color-accent-wash": "rgba(246,160,107,.1)",
  "--color-overlay-panel": "rgba(46,43,37,.4)",
  // `color-mix(in srgb, #2e2b25 50%, transparent)`, Organic's backdrop.
  "--color-overlay-dialog": "rgba(46,43,37,.5)",
  // Tints of the text color, as Organic's hover (7%) and press (14%).
  "--color-surface-inset": "rgba(249,244,237,.04)",
  "--color-surface-subtle": "rgba(249,244,237,.05)",
  "--color-surface-raised": "rgba(249,244,237,.08)",
  "--color-surface-chip": "rgba(249,244,237,.1)",
  "--color-track": "rgba(249,244,237,.12)",
  // A switched-off toggle: neutral-500, 3.5:1 on the surface (DEC-051.15).
  "--color-toggle-track-off": "#A19786",
  "--color-toggle-track-on": "#F6A06B",
  "--color-toggle-knob-on": "#2E2B25",
  // The tables draw the knob in neutral-200, 2.4:1 on neutral-500: the ground
  // color reaches 4.9:1 and matches the knob of the switched-on toggle.
  "--color-toggle-knob-off": "#2E2B25",
  "--color-skipped": "rgba(249,244,237,.25)",
  "--color-skipped-marker": "rgba(249,244,237,.35)",

  // Text. Never neutral-400: it was corrected in review as hard to read.
  "--color-text-primary": "#F9F4ED",
  "--color-text-secondary": "#EEE7DB",
  "--color-text-muted": "#DCD3C4",
  "--color-text-selected": "#FFE1D0",
  "--color-text-on-accent": "#2E2B25",
  "--color-text-on-error": "#2E2B25",

  // Accent: terracotta accent-400; the hover goes one step darker, as
  // Organic's, but to accent-500 (4.7:1 with the text on it) instead of
  // accent-600 (3.1:1). The second accent is the sage accent-2-400.
  "--color-accent": "#F6A06B",
  "--color-accent-hover": "#D67F48",
  "--color-accent-text": "#F6A06B",
  "--color-accent-2": "#AEBF92",

  // States (DEC-051.5): sage for connected and no problem, terracotta for
  // warnings, a neutral for notes. Organic has no red: the one red of errors
  // and destructive actions is light enough for 4.7:1 on the surface and
  // the ground, and to carry the ground color as its text (6.7:1). Its hover
  // is outside any ramp too, for the same reason: a darker shade of the same
  // red, as the accent darkens from 400 to 500 on hover, chosen to keep
  // 5.4:1 with the ground color on it.
  "--color-ok": "#AEBF92",
  "--color-warn": "#F6A06B",
  "--color-error": "#FF9494",
  "--color-error-hover": "#F07F82",
  "--color-error-text": "#FF9494",
  "--color-info": "#EEE7DB",

  // Node types and protocols. The unsupported color is for icons; its text
  // is the muted one.
  "--color-node-ssh": "#AEBF92",
  "--color-node-rdp": "#FFC6A5",
  "--color-node-credential": "#EEE7DB",
  "--color-node-folder": "#DCD3C4",
  "--color-node-unsupported": "#A19786",
  "--color-text-unsupported": "#DCD3C4",

  // The colors a node can take (ambiguity 15). They are the values written
  // in the documents, so they change with the color picker (phase 6).
  "--color-swatch-1": "#7FC2A0",
  "--color-swatch-2": "#7FA6D9",
  "--color-swatch-3": "#D9B45F",
  "--color-swatch-4": "#D98F7F",
  "--color-swatch-5": "#B79FD9",
  "--color-swatch-6": "#A8A297",

  // Typography: Figtree for the text, Caprasimo for the titles (Organic),
  // IBM Plex Mono for terminal, command and XML (DEC-051.2).
  "--font-ui": "'Figtree', system-ui, sans-serif",
  "--font-heading": "'Caprasimo', system-ui, sans-serif",
  "--font-mono": "'IBM Plex Mono', ui-monospace, monospace",
  "--font-size-hero": "64px",
  "--font-size-tile": "34px",
  "--font-size-node-title": "26px",
  "--font-size-empty-title": "24px",
  "--font-size-logo-large": "22px",
  "--font-size-counter": "22px",
  "--font-size-panel-title": "20px",
  "--font-size-dialog-title": "18px",
  "--font-size-logo": "16px",
  "--font-size-section-title": "15px",
  "--font-size-lead": "14.5px",
  "--font-size-mono-large": "14px",
  "--font-size-base": "13.5px",
  "--font-size-button": "13px",
  "--font-size-button-large": "13.5px",
  "--font-size-body": "13px",
  "--font-size-secondary": "12.5px",
  "--font-size-label": "12px",
  "--font-size-group": "11.5px",
  "--font-size-small": "11px",
  "--font-size-chevron": "10px",
  "--font-weight-regular": "400",
  // Figtree ships in 400, 600 and 700: the medium weight takes the 600 so it
  // stays heavier than the text, instead of falling back to the 400.
  "--font-weight-medium": "600",
  "--font-weight-strong": "600",
  "--font-weight-bold": "700",
  "--font-weight-heading": "400",
  "--line-height-heading": "1.12",
  "--line-height-tight": "1",
  "--line-height-default": "1.4",
  "--line-height-message": "1.45",
  "--line-height-body": "1.5",
  "--line-height-lead": "1.55",
  "--line-height-code": "1.6",
  "--line-height-terminal": "1.65",
  "--tracking-heading": "-.015em",
  "--tracking-hero": "-.04em",
  "--tracking-tile": "-.03em",
  "--tracking-title": "-.02em",
  "--tracking-panel": "-.01em",
  "--tracking-group": ".1em",
  "--tracking-password": ".2em",
  "--tracking-handle": "-2px",

  // Spacing: the scale of Organic (steps of 4.4 px; 5 and 7 fill its gaps) ...
  "--space-1": "4.4px",
  "--space-2": "8.8px",
  "--space-3": "13.2px",
  "--space-4": "17.6px",
  "--space-5": "22px",
  "--space-6": "26.4px",
  "--space-7": "30.8px",
  "--space-8": "35.2px",
  // ... and the off-scale values the mock uses, reproduced exactly.
  "--space-fine-1": "1px",
  "--space-fine-2": "2px",
  "--space-fine-3": "3px",
  "--space-fine-5": "5px",
  "--space-fine-6": "6px",
  "--space-fine-7": "7px",
  "--space-fine-9": "9px",
  "--space-fine-10": "10px",
  "--space-fine-11": "11px",
  "--space-fine-13": "13px",
  "--space-fine-14": "14px",
  "--space-fine-18": "18px",
  "--space-fine-22": "22px",
  "--space-fine-26": "26px",
  "--space-fine-28": "28px",
  "--space-fine-30": "30px",
  "--space-fine-36": "36px",

  // Sizes of the components (inventario §4).
  "--size-control": "38px",
  "--size-text-area": "52px",
  "--size-row": "34px",
  "--size-picker-row": "32px",
  "--size-indent": "18px",
  "--size-dot": "7px",
  "--size-dot-large": "9px",
  "--size-marker": "8px",
  "--size-route-point": "11px",
  // The bar of the window before the restyle (DEC-050): no stylesheet uses
  // these three since phase 3, they leave in phase 9. The traffic lights now
  // sit in the first `--size-bar-start` of the bar, and `trafficLightPosition`
  // follows from it (`app/Toolbar.module.css`).
  "--size-traffic-lights": "60px",
  "--size-traffic-lights-margin": "21px",
  "--size-window-bar": "56px",
  "--size-logo": "24px",
  "--size-logo-large": "30px",
  "--size-icon-badge": "13px",
  "--size-icon-vault": "14px",
  "--size-icon-list": "15px",
  "--size-icon": "16px",
  "--size-icon-tile": "20px",
  "--size-icon-editor": "22px",
  "--size-icon-detail": "26px",
  "--stroke-logo": "4",
  // Lucide at the 2.75 of Organic; the other strokes keep their ratio to it.
  "--stroke-icon": "2.75",
  "--stroke-icon-tile": "2.44",
  "--stroke-icon-badge": "3.06",
  "--stroke-icon-large": "2.29",
  "--size-spinner": "12px",
  "--size-swatch": "20px",
  "--size-toggle-width": "34px",
  "--size-toggle-height": "20px",
  "--size-toggle-knob": "16px",
  "--size-tile-large": "52px",
  "--size-tile": "44px",
  "--size-numeric-field": "56px",
  "--size-placeholder": "38px",
  "--size-connector": "24px",
  "--size-connector-short": "18px",
  "--size-connector-inherit": "20px",
  "--size-line": "2px",
  "--size-route-line": "3px",
  "--size-progress": "4px",
  "--size-minibar": "6px",
  "--size-stacked-bar": "10px",
  "--size-mode-list": "270px",
  "--size-picker-column": "220px",
  "--size-sidebar-max": "320px",
  // The narrowest sidebar and identity block of the detail (inventario
  // §2.16, §5.2).
  "--size-sidebar-min": "220px",
  "--size-detail-identity": "240px",
  "--size-label-column": "150px",
  "--size-session-label-column": "140px",
  "--size-import-label-column": "90px",
  "--size-tag-input": "80px",
  "--size-remove-column": "20px",
  "--size-secret-label": "110px",
  "--size-severity-column": "76px",
  "--size-report-column": "104px",
  "--size-key-type-column": "86px",
  "--size-preview-min-height": "300px",
  "--size-terminal-min-height": "240px",
  "--width-dialog-small": "440px",
  "--width-dialog-medium": "460px",
  "--width-dialog-wizard": "560px",
  "--width-dialog-preferences": "760px",
  "--width-dialog-selector": "820px",
  "--width-dialog-report": "860px",
  "--width-dialog-margin": "70px",
  "--width-side-panel": "620px",
  "--width-empty-state": "440px",
  // The cards of the RDP and Windows App tabs (inventario §5.4, DEC-033.4).
  "--width-session-card": "520px",
  "--width-session-failure": "560px",
  "--width-toast": "360px",
  "--width-context-menu": "220px",
  "--width-tooltip": "260px",
  "--width-name-field": "260px",
  "--border-width": "1px",
  "--border-width-strong": "1.5px",
  "--border-width-focus": "2px",

  // The base components of the restyle (handoff, «Elementi ricorrenti»):
  // measures the tokens above give with another value for the old look;
  // those leave in phase 9, when nothing uses them any more.
  // Organic's `.btn` and `.input` share 14 px; the large «Connetti» 17 px.
  "--font-size-action": "14px",
  "--font-size-action-hero": "17px",
  "--font-size-dialog-heading": "26px",
  "--line-height-action": "1.2",
  "--line-height-dialog-heading": "1.15",
  "--tracking-tag": ".02em",
  "--space-fine-12": "12px",
  "--space-fine-16": "16px",
  "--space-fine-20": "20px",
  // Organic's `.btn`: `var(--space-2) calc(var(--space-3) * 1.2)`.
  "--space-action-inline": "calc(var(--space-3) * 1.2)",
  "--size-icon-action": "17px",
  // The switch: 46 × 26 with a knob of 20, 42 × 24 with 18 in the editor.
  "--size-switch-width": "46px",
  "--size-switch-height": "26px",
  "--size-switch-knob": "20px",
  "--size-switch-width-compact": "42px",
  "--size-switch-height-compact": "24px",
  "--size-switch-knob-compact": "18px",
  // The stroke of the lines of the restyle: corner frames, steps, orbits.
  "--size-stroke": "2.5px",
  "--size-corner": "34px",
  "--size-section-dash": "26px",
  "--size-section-dash-height": "3px",
  "--width-dialog-compact": "350px",

  // The structure of the main window («2a Finestra principale»): the bar, a
  // pill 52 px tall whose first 92 px leave room for the traffic lights; the
  // body, index 206 px, map, detail card 356 px (320 px when narrow).
  "--size-bar": "52px",
  "--size-bar-start": "92px",
  "--size-bar-end": "8px",
  "--size-bar-search": "300px",
  "--size-icon-button": "36px",
  "--size-index": "206px",
  "--size-detail-card": "356px",
  "--size-detail-card-narrow": "320px",
  // The row of the index: its number in a column of 18 px, the third level
  // and the next ones `INDEX_INDENT_PX` further in at each level.
  "--size-index-number": "18px",
  "--size-index-indent": `${INDEX_INDENT_PX}px`,
  // The narrowest a name gets before the state of its row goes under it: a
  // few letters of Figtree; most of a name of the first level, in Caprasimo.
  "--size-index-name-min": "40px",
  "--size-index-root-name-min": "96px",
  // The vertical padding of the pill: 5 px at the row of 34 px, and in the
  // same proportion of the row of the compact density (about 3.8 px).
  "--size-index-row-padding": "calc(var(--size-row) * 5 / 34)",
  "--font-size-index-root": "19px",
  "--space-fine-4": "4px",
  "--space-fine-8": "8px",

  // The orbit map («La carta a orbite», `MAP`): dotted orbits of 2.5 px in
  // neutral-600, routes and credentials of 3.5 px, the line to the detail
  // card in neutral-400; dashed nodes (not supported, preview) and the faded
  // nodes of a search (28%) and of the usages of a credential (40%).
  "--color-map-orbit": "#82796A",
  "--color-map-link": "#C0B6A5",
  "--size-map-line": "3.5px",
  "--size-map-placeholder-stroke": "3px",
  "--size-map-label-max": `${MAP.labelMaxPx}px`,
  "--size-map-legend-line": "22px",
  "--size-map-legend-line-height": "4px",
  "--size-map-empty-text": "380px",
  // A state of the map in the gallery: about the column of a small window.
  "--size-map-specimen-width": "480px",
  "--size-map-specimen-height": "500px",
  "--dash-map-inner": "1 10",
  "--dash-map-outer": "1 13",
  "--dash-map-node": "3 5",
  "--dash-map-ghost": "5 7",
  "--opacity-map-halo": ".45",
  "--opacity-map-search": ".28",
  "--opacity-map-usage": ".4",
  "--font-size-map-centre": `${MAP.centreFontPx}px`,
  "--font-size-map-selected": `${MAP.selectedFontPx}px`,
  "--font-size-map-system-open": `${MAP.systemOpenFontPx}px`,
  "--font-size-map-label": `${MAP.labelFontPx}px`,
  "--font-size-map-label-systems": `${MAP.systems.labelFontPx}px`,
  "--font-size-map-selected-systems": `${MAP.systems.selectedFontPx}px`,
  "--font-size-map-root": `${MAP.rootFontPx}px`,
  "--font-size-map-count": `${MAP.countFontPx}px`,
  "--line-height-map": `${MAP.lineEm}`,

  // Radii: the scale of Organic, and its rounded frame of cards and dialogs
  // (radius-lg × 1.15, about 32 px) ...
  "--radius-sm": "8px",
  "--radius-md": "16px",
  "--radius-lg": "28px",
  "--radius-xl": "calc(var(--radius-lg) * 1.15)",
  "--radius-pill": "999px",
  "--radius-round": "50%",
  // ... which the radii of today follow by use: lines, bars, rows and
  // controls are pills; small marks 8 px; inner cards, menus and toasts
  // 16 px; inner panels and the terminal 28 px; panels and dialogs the frame.
  "--radius-line": "var(--radius-pill)",
  "--radius-route": "var(--radius-pill)",
  "--radius-tiny": "var(--radius-sm)",
  "--radius-bar": "var(--radius-pill)",
  "--radius-segment": "var(--radius-pill)",
  "--radius-small": "var(--radius-sm)",
  "--radius-row": "var(--radius-pill)",
  "--radius-control": "var(--radius-pill)",
  "--radius-card": "var(--radius-md)",
  "--radius-panel": "var(--radius-lg)",
  "--radius-surface": "var(--radius-xl)",

  // Shadows of Organic, on the ground color at 14, 16 and 22% ...
  "--shadow-sm": "0 1px 2px rgba(46,43,37,.14)",
  "--shadow-md": "0 3px 10px rgba(46,43,37,.16)",
  "--shadow-lg": "0 12px 32px rgba(46,43,37,.22)",
  // ... which the shadows of today follow by size.
  "--shadow-edge": "var(--shadow-sm)",
  "--shadow-modal": "var(--shadow-lg)",
  "--shadow-drag": "var(--shadow-md)",
  "--shadow-drop-target": "inset 0 2px 0 var(--color-accent-text)",
  // Glass and opacity: the menu blurs what is behind it by 10 px.
  "--blur-panel": "blur(10px)",
  "--blur-modal": "blur(10px)",
  "--opacity-disabled": ".45",
  "--opacity-dragging": ".45",

  // Motion (inventario §2.14, §3.2).
  "--duration-fast": "160ms",
  "--duration-base": "260ms",
  "--duration-slow": "480ms",
  "--duration-spinner": "800ms",
  "--delay-tooltip": `${TOOLTIP_DELAY_MS}ms`,
  "--ease-spring": "cubic-bezier(.34,1.56,.64,1)",
  // The common curve of the restyle (handoff, «Movimento»).
  "--ease-out": `cubic-bezier(${MOTION.ease.join(",")})`,
  // The motion of the restyle (`MOTION`, `design/motion/`).
  "--duration-entrance": `${MOTION.entranceMs}ms`,
  "--delay-entrance": `${MOTION.entranceDelayMs}ms`,
  "--delay-entrance-step": `${MOTION.entranceStepMs}ms`,
  "--motion-entrance-distance": `${MOTION.entranceOffsetPx}px`,
  "--duration-draw": `${MOTION.drawMs}ms`,
  "--delay-draw": `${MOTION.drawDelayMs}ms`,
  "--duration-magnet": `${MOTION.magnetReturnMs}ms`,
  "--duration-orbit-short": `${MOTION.orbitShortS}s`,
  "--duration-orbit-medium": `${MOTION.orbitMediumS}s`,
  "--duration-orbit-long": `${MOTION.orbitLongS}s`,
  "--duration-orbit-inner": `${MOTION.orbitInnerS}s`,
  "--duration-orbit-placeholder": `${MOTION.orbitPlaceholderS}s`,
  "--duration-orbit-unsupported": `${MOTION.orbitUnsupportedS}s`,
  "--duration-fade-line": `${MOTION.fadeLineMs}ms`,
  // Multiplies the delays of entrances and lines: 0 puts them in place at once.
  "--motion-delay-scale": "1",
  // Orbits turn; «Fermo» stops them where they are.
  "--motion-orbit-state": "running",
  // The light of the cursor on a card (handoff, «Scheda con luce del
  // cursore»): `color-mix(in srgb, var(--color-accent) 22%, transparent)`,
  // and 26% on the card of the menu.
  "--size-spotlight": "280px",
  "--color-spotlight": "rgba(246,160,107,.22)",
  "--color-spotlight-menu": "rgba(246,160,107,.26)",
  "--motion-enter-scale": ".96",
  "--motion-press-scale": ".96",
  "--motion-enter-offset": "16px",
  "--motion-panel-offset": "100%",
  "--motion-shake-offset": "4px",
  "--motion-lift-rotation": "-1.2deg",

  // Stacking (inventario §2.13, the proposal).
  "--z-canvas": "0",
  "--z-app": "1",
  "--z-panel": "10",
  "--z-dialog": "20",
  "--z-popover": "30",
  "--z-toast": "40",
} as const;

/** The name of a design token. */
export type TokenName = keyof typeof tokens;

/** The compact density (ambiguity 8: rows 26 px and text 12.5 px). */
export const compactTokens = {
  "--size-row": "26px",
  "--font-size-base": "12.5px",
} as const satisfies Partial<Record<TokenName, string>>;

/**
 * The level «Fermo» (DEC-051.11, which supersedes the fades of 120 ms of
 * ambiguity 5): nothing moves. Every transition and animation of the
 * components ends at once, entrances are in place, lines already drawn and
 * orbits still. Nothing in the code waits for `transitionend` or
 * `animationend`, so the zero durations break no flow.
 */
export const reducedMotionTokens = {
  "--duration-fast": "0ms",
  "--duration-base": "0ms",
  "--duration-slow": "0ms",
  "--ease-spring": "var(--ease-out)",
  "--motion-enter-scale": "1",
  "--motion-press-scale": "1",
  "--motion-enter-offset": "0px",
  "--motion-panel-offset": "0px",
  "--motion-shake-offset": "0px",
  "--motion-lift-rotation": "0deg",
  "--duration-entrance": "0ms",
  "--motion-entrance-distance": "0px",
  "--duration-draw": "0ms",
  "--duration-fade-line": "0ms",
  "--duration-magnet": "0ms",
  "--motion-delay-scale": "0",
  "--motion-orbit-state": "paused",
} as const satisfies Partial<Record<TokenName, string>>;

/**
 * The colors of the background constellation, as RGB channels: lines in
 * neutral-300, points in accent-2-400 (handoff, «Movimento»).
 */
export const constellationColors = {
  line: "220,211,196",
  point: "174,191,146",
} as const;

function declarations(values: Readonly<Record<string, string>>): string {
  return Object.entries(values)
    .map(([name, value]) => `${name}:${value};`)
    .join("");
}

/**
 * The stylesheet with every token: the defaults, the compact density and the
 * level «Fermo». The level is the `data-motion` of the root, which the motion
 * level writes from the preference and the system setting
 * (`motion/motionLevel.ts`); the system setting alone applies until it does.
 */
export function tokenStylesheet(): string {
  const reduced = declarations(reducedMotionTokens);
  return [
    `:root{${declarations(tokens)}}`,
    `:root[data-density="compact"]{${declarations(compactTokens)}}`,
    `:root[data-motion="reduced"]{${reduced}}`,
    `@media (prefers-reduced-motion: reduce){:root:not([data-motion]){${reduced}}}`,
  ].join("\n");
}

const STYLESHEET_ID = "portolano-tokens";

/** Defines the tokens in the document of `root`, for the stylesheets to use. */
export function applyTokens(root: HTMLElement): void {
  const document = root.ownerDocument;
  if (document.getElementById(STYLESHEET_ID)) {
    return;
  }
  const style = document.createElement("style");
  style.id = STYLESHEET_ID;
  style.textContent = tokenStylesheet();
  document.head.append(style);
}
