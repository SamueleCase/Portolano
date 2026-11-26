import { useId, useState } from "react";

import { GuardedButton } from "../../app/GuardedButton";
import { NewConnectionMenu } from "../../app/NewConnectionMenu";
import { useWindowActions } from "../../app/windowActions";
import { classNames } from "../../components/classNames";
import type { VaultBackend } from "../../components/SecretBadge";
import { entrance } from "../../design/motion/sequence";
import { texts } from "../../i18n/it";
import styles from "./EmptyDocument.module.css";

/**
 * The empty document (inventario §5.1, «S9 Documento vuoto»): the first
 * connection or an import; the sentence on the passwords names the vault of
 * the configuration. A large title over the room of the map, with no card:
 * the empty orbits beside it are the map's (phase 4).
 */
export function EmptyDocument({ backend }: { backend: VaultBackend }) {
  const t = texts.firstRun.empty;
  const titleId = useId();
  const actions = useWindowActions();
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const unavailable = texts.app.reasons.unavailable;
  // In the order of the table: the title, the text, the buttons.
  const title = entrance(0);
  const text = entrance(1);
  const buttons = entrance(2);
  return (
    <section className={styles.empty} aria-labelledby={titleId}>
      <h2 id={titleId} className={classNames(styles.title, title.className)} style={title.style}>
        {t.title}
      </h2>
      <p className={classNames(styles.text, text.className)} style={text.style}>
        {t.text[backend]}
      </p>
      <div className={classNames(styles.actions, buttons.className)} style={buttons.style}>
        <GuardedButton
          ref={setAnchor}
          variant="primary"
          size="large"
          magnetic
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          reason={actions.offers("editor") ? undefined : unavailable}
          onClick={() => setMenuOpen(true)}
        >
          {t.newConnection}
        </GuardedButton>
        <GuardedButton
          size="large"
          reason={actions.offers("import") ? undefined : unavailable}
          onClick={actions.openImport}
        >
          {t.import}
        </GuardedButton>
        {menuOpen && anchor && (
          <NewConnectionMenu anchor={anchor} onClose={() => setMenuOpen(false)} />
        )}
      </div>
    </section>
  );
}
