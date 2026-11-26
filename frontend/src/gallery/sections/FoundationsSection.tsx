import type { CSSProperties } from "react";

import { Logo, LogoMark } from "../../components/Logo";
import type { TokenName } from "../../design/tokens";
import { gallery } from "../../i18n/gallery";
import styles from "../Gallery.module.css";
import { GallerySection, Specimen } from "../GallerySection";

const STEPS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

/** The three ramps of Organic, from the lightest step. */
const ramps: TokenName[][] = [
  STEPS.map((step): TokenName => `--color-neutral-${step}`),
  STEPS.map((step): TokenName => `--color-accent-${step}`),
  STEPS.map((step): TokenName => `--color-accent-2-${step}`),
];

/** The semantic colors, as the components use them. */
const colors: TokenName[] = [
  "--color-bg",
  "--color-surface",
  "--color-glass-panel",
  "--color-field",
  "--color-hover",
  "--color-active",
  "--color-terminal",
  "--color-text-primary",
  "--color-text-secondary",
  "--color-text-muted",
  "--color-text-selected",
  "--color-accent",
  "--color-accent-hover",
  "--color-accent-text",
  "--color-text-on-accent",
  "--color-accent-2",
  "--color-ok",
  "--color-warn",
  "--color-error",
  "--color-error-hover",
  "--color-info",
  "--color-node-ssh",
  "--color-node-rdp",
  "--color-node-credential",
  "--color-node-folder",
  "--color-node-unsupported",
  "--color-divider",
  "--color-border-control",
  "--color-toggle-track-off",
  "--color-toggle-track-on",
];

const families: TokenName[] = ["--font-heading", "--font-ui", "--font-mono"];

const typeScale: TokenName[] = [
  "--font-size-node-title",
  "--font-size-panel-title",
  "--font-size-dialog-title",
  "--font-size-base",
  "--font-size-secondary",
  "--font-size-label",
];

const radii: TokenName[] = ["--radius-sm", "--radius-md", "--radius-lg", "--radius-xl"];

const shadows: TokenName[] = ["--shadow-sm", "--shadow-md", "--shadow-lg"];

function swatch(name: TokenName): CSSProperties & { "--swatch": string } {
  return { "--swatch": `var(${name})` };
}

function Swatches({ names }: { names: readonly TokenName[] }) {
  return (
    <div className={styles.swatches}>
      {names.map((name) => (
        <span key={name} className={styles.swatch} style={swatch(name)}>
          <span className={styles.chip} />
          {name.replace("--color-", "")}
        </span>
      ))}
    </div>
  );
}

/**
 * Chips of the surface color, each with one radius or one shadow. The radius
 * chips are three tiles tall: on a tile, 28 px and the frame are both pills.
 */
function Shapes({ names, look }: { names: readonly TokenName[]; look: "radius" | "shadow" }) {
  return (
    <div className={styles.swatches}>
      {names.map((name) => (
        <span key={name} className={styles.swatch} style={swatch("--color-surface")}>
          <span
            className={styles.chip}
            style={
              look === "radius"
                ? { borderRadius: `var(${name})`, height: "calc(var(--size-tile) * 3)" }
                : { boxShadow: `var(${name})` }
            }
          />
          {name.replace("--", "")}
        </span>
      ))}
    </div>
  );
}

const caption = gallery.caption;

/** The normal cut of the mark at its smallest size, next to the small cut of the logo. */
const normalMark: CSSProperties = {
  width: "var(--size-mark-normal-min)",
  height: "var(--size-mark-normal-min)",
};

/** The logo, the palette with its ramps, the fonts, the type scale and the shapes. */
export function FoundationsSection() {
  return (
    <GallerySection id="foundations" title={gallery.section.foundations}>
      <div className={styles.grid}>
        <Specimen label={caption.logoToolbar}>
          <Logo />
        </Specimen>
        <Specimen label={caption.logoFirstRun}>
          <Logo size="first-run" />
        </Specimen>
        <Specimen label={caption.mark}>
          <Logo wordmark={false} />
          <LogoMark aria-hidden="true" style={normalMark} data-testid="mark-normal" />
        </Specimen>
      </div>
      <Specimen label={caption.colors}>
        <div className={styles.column}>
          {ramps.map((ramp) => (
            <Swatches key={ramp[0]} names={ramp} />
          ))}
          <Swatches names={colors} />
        </div>
      </Specimen>
      <Specimen label={caption.typeScale}>
        <div className={styles.column}>
          {families.map((family) => (
            <div key={family} className={styles.typeRow}>
              <span className={styles.typeName}>{family.replace("--", "")}</span>
              <span
                style={{ fontFamily: `var(${family})`, fontSize: "var(--font-size-panel-title)" }}
              >
                {caption.typeSample}
              </span>
            </div>
          ))}
          {typeScale.map((size) => (
            <div key={size} className={styles.typeRow}>
              <span className={styles.typeName}>{size.replace("--font-size-", "")}</span>
              <span style={{ fontSize: `var(${size})` }}>{caption.typeSample}</span>
            </div>
          ))}
        </div>
      </Specimen>
      {/* No caption names radii and shadows yet: it is a new string. */}
      <Specimen label="">
        <div className={styles.column}>
          <Shapes names={radii} look="radius" />
          <Shapes names={shadows} look="shadow" />
        </div>
      </Specimen>
    </GallerySection>
  );
}
