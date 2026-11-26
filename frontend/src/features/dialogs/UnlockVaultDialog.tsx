import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { TextField } from "../../components/TextField";
import { texts } from "../../i18n/it";
import { presentFailure } from "../../ipc/errors";
import { useUnlockVault } from "../../ipc/mutations";
import { vaultStatusQuery } from "../../ipc/queries";
import styles from "./Dialogs.module.css";

interface UnlockVaultDialogProps {
  open: boolean;
  /** "Apri senza segreti", Esc or a click on the veil: the vault stays locked. */
  onClose: () => void;
  /** The vault opened with the master password typed. */
  onUnlocked: () => void;
}

/**
 * The unlock dialog of the file vault (inventario §5.10, «S5 Dialoghi»):
 * the master password goes to `unlock_vault` in one command and its field
 * empties at once; a wrong one shows the error under the field. The path of
 * the vault is the subtitle; "Apri senza segreti" on the left, "Sblocca", the
 * default action, on the right, as in every dialog.
 */
export function UnlockVaultDialog(props: UnlockVaultDialogProps) {
  return props.open ? <OpenUnlockVaultDialog {...props} /> : null;
}

function OpenUnlockVaultDialog({ onClose, onUnlocked }: UnlockVaultDialogProps) {
  const t = texts.dialogs.unlock;
  const field = useRef<HTMLInputElement>(null);
  const unlock = useUnlockVault();
  const { data: vault } = useQuery(vaultStatusQuery);
  const [error, setError] = useState<string>();
  // Each master password sent gets a new field: the undo of the old one would give it back.
  const [generation, setGeneration] = useState(0);

  const submit = () => {
    const input = field.current;
    if (!input || unlock.isPending) return;
    const masterPassword = input.value;
    input.value = "";
    setGeneration((current) => current + 1);
    setError(undefined);
    unlock
      .mutateAsync(masterPassword)
      .then(onUnlocked)
      .catch((failure: unknown) => {
        setError(presentFailure(failure).message);
        field.current?.focus();
      });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={t.title}
      // The dialog makes the path visible (DEC-024), as every subtitle.
      subtitle={vault?.path || undefined}
      width="small"
      onSubmit={submit}
      footer={
        <>
          <Button onClick={onClose}>{t.withoutSecrets}</Button>
          <Button variant="primary" type="submit" magnetic loading={unlock.isPending}>
            {t.unlock}
          </Button>
        </>
      }
    >
      <TextField
        key={generation}
        ref={field}
        label={t.field}
        type="password"
        autoComplete="current-password"
        message={error ? { tone: "error", text: error } : undefined}
        shake={Boolean(error)}
      />
      <p className={styles.hint}>{t.hint}</p>
    </Dialog>
  );
}
