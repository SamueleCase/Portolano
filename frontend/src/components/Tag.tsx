import { interpolate } from "../i18n/format";
import { texts } from "../i18n/it";
import { classNames } from "./classNames";
import styles from "./Tag.module.css";
import { visibleText } from "./visibleText";

/** The colors of a tag of Organic: three fills, or the outline (handoff, «Tag»). */
export type TagTone = "accent" | "accent-2" | "neutral" | "outline";

const toneClass: Record<TagTone, string | undefined> = {
  accent: styles.accent,
  "accent-2": styles.accent2,
  neutral: styles.neutral,
  outline: styles.outline,
};

type TagVariant = "tree" | "detail" | "editor";

/** A node's own tags are neutral, as in the detail card of «2a»; elsewhere an outline. */
const defaultTone: Record<TagVariant, TagTone> = {
  tree: "outline",
  detail: "neutral",
  editor: "neutral",
};

interface TagProps {
  /** A tag of the document: untrusted text. */
  name: string;
  /** `detail`: on the node header; `editor`: with "×". */
  variant?: TagVariant;
  /** The color, when not the one of the variant. */
  tone?: TagTone | undefined;
  onRemove?: (() => void) | undefined;
}

/** A tag of a node (inventario §4.12): a pill of 11 px. */
export function Tag({ name, variant = "tree", tone, onRemove }: TagProps) {
  const shown = visibleText(name);
  return (
    <span
      className={classNames(
        styles.tag,
        onRemove && styles.removable,
        toneClass[tone ?? defaultTone[variant]],
      )}
    >
      {shown}
      {onRemove && (
        <button
          type="button"
          className={styles.remove}
          aria-label={interpolate(texts.components.tagInput.remove, { tag: shown })}
          onClick={onRemove}
        >
          ×
        </button>
      )}
    </span>
  );
}
