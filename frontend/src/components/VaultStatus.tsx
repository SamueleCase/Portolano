import { plural } from "../i18n/format";
import { texts } from "../i18n/it";
import { LockIcon } from "./icons/LockIcon";
import styles from "./VaultStatus.module.css";
import { Tooltip } from "./Tooltip";

/** The vault as the sidebar footer shows it (ambiguity 20). */
export type VaultFooterState =
  { backend: "keychain" } | { backend: "file"; locked: boolean; fileName: string };

interface VaultStatusProps {
  vault: VaultFooterState;
  /** The nodes of the document; none while it loads. */
  nodeCount?: number | undefined;
  /** Opens the unlock dialog; only offered for a locked file vault. */
  onUnlock: () => void;
}

/**
 * The footer of the index (inventario §5.1, ambiguity 20; «2a Finestra
 * principale»): "Portachiavi di sistema" without state for the Keychain; for
 * the file vault its state, clickable to unlock while locked, with the file
 * name in the tooltip. The nodes of the document are counted under it.
 */
export function VaultStatus({ vault, nodeCount, onUnlock }: VaultStatusProps) {
  const t = texts.components.vault;
  const count = nodeCount !== undefined && (
    <span className={styles.count}>{plural(nodeCount, t.nodes)}</span>
  );
  if (vault.backend === "keychain") {
    return (
      <footer className={styles.footer}>
        <span className={styles.state}>
          <span className={styles.ok}>
            <LockIcon size="vault" />
          </span>
          <span>{t.keychain}</span>
        </span>
        {count}
      </footer>
    );
  }
  const label = vault.locked ? t.fileLocked : t.fileUnlocked;
  return (
    <footer className={styles.footer}>
      <Tooltip content={vault.fileName}>
        {vault.locked ? (
          <button type="button" className={styles.unlock} onClick={onUnlock}>
            <LockIcon size="vault" />
            <span>{label}</span>
          </button>
        ) : (
          <span className={styles.state} tabIndex={0}>
            <span className={styles.ok}>
              <LockIcon open size="vault" />
            </span>
            <span>{label}</span>
          </span>
        )}
      </Tooltip>
      {count}
    </footer>
  );
}
