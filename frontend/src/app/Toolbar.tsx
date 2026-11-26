import type { ReactNode } from "react";

import { Button } from "../components/Button";
import { classNames } from "../components/classNames";
import { Logo } from "../components/Logo";
import { entrance } from "../design/motion/sequence";
import { usePreferencesRequest } from "../features/preferences/preferencesRequest";
import { AddMenu } from "../features/tree/AddMenu";
import { SearchField } from "../features/tree/SearchField";
import { texts } from "../i18n/it";
import { closeRequest } from "../state/requests";
import { Breadcrumbs } from "./Breadcrumbs";
import styles from "./Toolbar.module.css";

/**
 * The pill of the bar, the first to come in. It drags the window
 * (`data-tauri-drag-region`), its controls excepted.
 */
function Bar({ children }: { children: ReactNode }) {
  const motion = entrance(0);
  return (
    <header
      aria-label={texts.app.toolbar.label}
      className={classNames(styles.bar, motion.className)}
      style={motion.style}
      data-tauri-drag-region=""
    >
      <Logo />
      {children}
    </header>
  );
}

/** The title of the page of the preferences in the place of the path, and «Chiudi» (S4). */
function PreferencesControls({ onClose }: { onClose: () => void }) {
  const t = texts.preferences;
  return (
    <>
      <span className={styles.page} data-tauri-drag-region="">
        {t.title}
      </span>
      <Button variant="primary" magnetic className={styles.close} onClick={onClose}>
        {t.close}
      </Button>
    </>
  );
}

/**
 * The bar of the window (handoff, «2a Finestra principale», DEC-051.10): a
 * pill whose left end leaves room for the native traffic lights (no fake
 * ones, §8; DEC-050.1), then the logo, the path of the selection, the search
 * and the "+" of the new nodes and the import. "Connetti" lives in the
 * detail card. While the preferences are the page of the window (S4,
 * DEC-051.12) the bar names them and closes them instead.
 */
export function Toolbar({ documentName }: { documentName: string }) {
  const preferences = usePreferencesRequest();
  return (
    <Bar>
      {preferences ? (
        <PreferencesControls onClose={() => closeRequest(preferences.id)} />
      ) : (
        <>
          <Breadcrumbs documentName={documentName} />
          <SearchField />
          <AddMenu />
        </>
      )}
    </Bar>
  );
}

/**
 * The bar over the page of the preferences without a document (the first
 * run): the same pill, with only their title and «Chiudi».
 */
export function PreferencesBar({ onClose }: { onClose: () => void }) {
  return (
    <Bar>
      <PreferencesControls onClose={onClose} />
    </Bar>
  );
}
