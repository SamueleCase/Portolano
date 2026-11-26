import type { CSSProperties, HTMLAttributes, Ref } from "react";

import { texts } from "../i18n/it";
import { classNames } from "./classNames";
import { HighlightedText } from "./HighlightedText";
import { nodeColor } from "./nodeColor";
import type { NodeKind } from "./nodeKind";
import type { SecretState, VaultBackend } from "./SecretBadge";
import type { DotState } from "./StatusDot";
import styles from "./TreeRow.module.css";

/** What a row knows of its node besides the name (inventario §4.19). */
export type TreeRowMeta =
  | { kind: "host"; host: string }
  | { kind: "secret"; state: SecretState; backend: VaultBackend }
  /** A closed folder: all its descendants (ambiguity 21). */
  | { kind: "descendants"; count: number };

interface TreeRowProps extends Omit<HTMLAttributes<HTMLDivElement>, "color"> {
  name: string;
  kind: NodeKind;
  /** 0 for the root level. */
  depth: number;
  /**
   * The number of a row of the root level, "01" (handoff, «Riga dell'indice»);
   * the rows below keep its column empty, so that the names align.
   */
  number?: string | undefined;
  /** Only folders: open or closed. */
  expanded?: boolean | undefined;
  selected?: boolean;
  favorite?: boolean;
  /** The color of the node, a dot before the name (ambiguity 15). */
  color?: string | null | undefined;
  meta?: TreeRowMeta | undefined;
  session?: DotState;
  /** The part of the name that matches the search. */
  highlight?: string | undefined;
  /** Drag and drop (inventario §3.4): the line above, or the folder that receives. */
  dropTarget?: "before" | "inside" | undefined;
  dragging?: boolean;
  ref?: Ref<HTMLDivElement>;
}

const secretMeta: Record<SecretState, string> = {
  present: "",
  absent: texts.components.tree.meta.absent,
  staged: texts.components.tree.meta.staged,
  locked: texts.components.tree.meta.locked,
};

/**
 * The state of a session in the short words of its badge («connesso», «in
 * corso», «errore», as S1 and S13 write it in the index): the long ones of
 * the dot do not fit the narrow index. The accessible name keeps them.
 */
const sessionStates: Partial<Record<DotState, string>> = {
  connecting: texts.components.statusBadge.connecting,
  connected: texts.components.statusBadge.connected,
  failed: texts.components.statusBadge.error,
};

/**
 * What the row writes on its right (handoff, «Riga dell'indice»: a count or a
 * state): the session first, then the state of an unsupported node or of the
 * secret of a credential, the count of a closed folder. A state is always in
 * words, never in a color alone (SPEC-UI §1.6), and always whole: the name
 * gives way first, and under its minimum the state goes to a second line.
 * The host of a connection stays in the accessible name of the row, which
 * the narrow index has no room to show.
 */
function metaText(
  meta: TreeRowMeta | undefined,
  kind: NodeKind,
  expanded: boolean | undefined,
  session: DotState,
): string | undefined {
  const t = texts.components;
  const shortState = sessionStates[session];
  if (shortState !== undefined) return shortState.toLowerCase();
  if (kind === "unsupported") return t.tree.meta.unsupported;
  switch (meta?.kind) {
    case "secret":
      return meta.state === "present" ? t.tree.meta.present[meta.backend] : secretMeta[meta.state];
    case "descendants":
      return expanded ? undefined : String(meta.count);
    case "host":
    case undefined:
      return undefined;
  }
}

/**
 * A row of the numbered index (handoff, «Riga dell'indice»), in every state
 * of inventario §4.19, with the roles of a `treeitem`. The tree itself
 * (Headless Tree) passes its own props and handlers through.
 */
export function TreeRow({
  name,
  kind,
  depth,
  number,
  expanded,
  selected = false,
  favorite = false,
  color,
  meta,
  session = "idle",
  highlight,
  dropTarget,
  dragging = false,
  className,
  style,
  ...rest
}: TreeRowProps) {
  const folder = kind === "folder";
  const shownMeta = metaText(meta, kind, expanded, session);
  const dot = nodeColor(color);
  // The indentation of the index lives in the stylesheet.
  const rowStyle: CSSProperties & { "--tree-depth": number } = { ...style, "--tree-depth": depth };
  return (
    <div
      role="treeitem"
      aria-level={depth + 1}
      aria-expanded={folder ? Boolean(expanded) : undefined}
      aria-selected={selected}
      {...rest}
      className={classNames(
        styles.row,
        depth === 0 && styles.root,
        selected && styles.selected,
        dropTarget === "before" && styles.dropBefore,
        dropTarget === "inside" && styles.dropInside,
        dragging && styles.dragging,
        kind === "unsupported" && styles.unsupported,
        className,
      )}
      style={rowStyle}
    >
      <span className={styles.number} aria-hidden="true">
        {number}
      </span>
      <span className={styles.body}>
        <span className={styles.label}>
          {dot && <span className={styles.color} style={{ background: dot }} aria-hidden="true" />}
          <span className={styles.name}>
            <HighlightedText text={name} match={highlight} />
          </span>
          {favorite && (
            <span className={styles.star} role="img" aria-label={texts.components.tree.favorite}>
              ★
            </span>
          )}
        </span>
        {shownMeta !== undefined && <span className={styles.meta}>{shownMeta}</span>}
      </span>
    </div>
  );
}
