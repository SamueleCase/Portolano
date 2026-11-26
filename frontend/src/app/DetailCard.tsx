import type { RefObject } from "react";

import { Card } from "../components/Card";
import { classNames } from "../components/classNames";
import { isConnection } from "../components/nodeKind";
import type { VaultBackend } from "../components/SecretBadge";
import { DetailPanel } from "../features/details/DetailPanel";
import type { TreeEntry } from "../features/tree/treeModel";
import { texts } from "../i18n/it";
import styles from "./DetailCard.module.css";
import { useFirstEntrance } from "./firstEntrance";
import { GuardedButton } from "./GuardedButton";
import { useWindowActions } from "./windowActions";

interface DetailCardProps {
  /** The selected node, if there is one. */
  selected: TreeEntry | undefined;
  backend: VaultBackend;
  /** Whether the card has already come in, in this window. */
  seenRef: RefObject<boolean>;
}

/**
 * The detail card (handoff, «2a Finestra principale»): a card with the corner
 * frame and the light of the cursor. On top «Connetti», the whole width, with
 * the arrow and the magnet: the button that was in the bar, with its reason,
 * its shortcut and its tooltip (DEC-051.10). Under it the detail of today,
 * which scrolls (phase 5 redraws it).
 */
export function DetailCard({ selected, backend, seenRef }: DetailCardProps) {
  const { reasons, shortcuts, toolbar } = texts.app;
  const actions = useWindowActions();
  const connectable = selected !== undefined && isConnection(selected.kind);
  // The fourth to come in (bar, index, tabs, card), the first time only.
  const { ref, motion } = useFirstEntrance<HTMLDivElement>(seenRef, 3);

  return (
    <Card
      ref={ref}
      role="region"
      aria-label={texts.components.statusDot.detail}
      large
      frame="accent"
      spotlight
      className={classNames(styles.card, motion.className)}
      style={motion.style}
    >
      <GuardedButton
        variant="primary"
        size="hero"
        arrow
        magnetic
        reason={connectable ? undefined : reasons.notConnection}
        hint={toolbar.connect}
        shortcut={shortcuts.connect}
        onClick={() => selected && actions.connect(selected.node.id)}
      >
        {toolbar.connect}
      </GuardedButton>
      <div className={styles.scroll}>
        {selected ? (
          <DetailPanel key={selected.node.id} entry={selected} backend={backend} />
        ) : (
          <p className={styles.hint}>{texts.app.work.noSelection}</p>
        )}
      </div>
    </Card>
  );
}
