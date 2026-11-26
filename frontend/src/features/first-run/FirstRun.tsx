import { useQuery } from "@tanstack/react-query";
import { useCallback, useId } from "react";

import { PreferencesBar } from "../../app/Toolbar";
import { useShortcuts } from "../../app/useWindowCommands";
import { useWindowActions } from "../../app/windowActions";
import type { WindowCommand } from "../../app/windowCommands";
import { classNames } from "../../components/classNames";
import { GroupHeader } from "../../components/GroupHeader";
import { visibleText } from "../../components/visibleText";
import { entrance } from "../../design/motion/sequence";
import { texts } from "../../i18n/it";
import { useBackendEvents } from "../../ipc/events";
import { recentDocumentsQuery } from "../../ipc/queries";
import { closeRequest } from "../../state/requests";
import { usePreferencesRequest } from "../preferences/preferencesRequest";
import { PreferencesSlot } from "../preferences/PreferencesSlot";
import styles from "./FirstRun.module.css";
import { FirstRunScene } from "./FirstRunScene";
import { useDocumentActions } from "./useDocumentActions";

/**
 * The lead of the first run as the table sets it: its first sentence as the
 * title, the rest under it. Until the texts have the two parts, they are
 * cut from the one sentence of today, at its first full stop.
 */
function splitLead(lead: string): [string, string] {
  const end = lead.indexOf(". ");
  return end < 0 ? [lead, ""] : [lead.slice(0, end + 1), lead.slice(end + 2)];
}

/**
 * The first run (inventario §5.12, «2a Primo avvio»): no document is open. A
 * new document or an existing one, both chosen with the native dialog
 * (SPEC-UI §4.6), as two cards on the orbits of the mark; the recent
 * documents under the title (DEC-051.13). Nothing else is on screen, so
 * nothing is modal and the background stays at full intensity.
 */
export function FirstRun() {
  const t = texts.firstRun;
  const recentId = useId();
  const { createNew, openChosen, openRecent, busy } = useDocumentActions();
  const { openPreferences } = useWindowActions();
  const recent = useQuery(recentDocumentsQuery);
  const recents = recent.data?.filter((document) => document.exists) ?? [];
  const preferences = usePreferencesRequest();
  const [title, subtitle] = splitLead(t.lead);
  // The order of the table: the wordmark, the title, its line, then the cards (3 and 5).
  const brand = entrance(0);
  const heading = entrance(1);
  const lead = entrance(2);
  const list = entrance(4);

  // Without a document only the File menu and the preferences make sense.
  const run = useCallback(
    (command: WindowCommand) => {
      if (command.kind === "newDocument") void createNew();
      if (command.kind === "openDocument") void openChosen();
      if (command.kind === "openRecent") void openRecent(command.path);
      if (command.kind === "preferences") openPreferences();
    },
    [createNew, openChosen, openRecent, openPreferences],
  );
  useBackendEvents({ onMenu: run });
  useShortcuts(run);

  return (
    <>
      <main className={styles.screen} inert={preferences !== undefined}>
        <p
          className={classNames(styles.brand, brand.className)}
          style={brand.style}
          aria-hidden="true"
        >
          {texts.components.logo.wordmark}
        </p>
        <FirstRunScene
          busy={busy}
          onCreate={() => void createNew()}
          onOpen={() => void openChosen()}
        />
        <div className={styles.intro}>
          {/* Read whole, as the texts have it; shown in two parts. */}
          <h1 className={styles.hidden}>{t.lead}</h1>
          <p
            className={classNames(styles.title, heading.className)}
            style={heading.style}
            aria-hidden="true"
          >
            {title}
          </p>
          <p
            className={classNames(styles.lead, lead.className)}
            style={lead.style}
            aria-hidden="true"
          >
            {subtitle}
          </p>
          {recents.length > 0 && (
            <nav
              aria-labelledby={recentId}
              className={classNames(styles.recents, list.className)}
              style={list.style}
            >
              <GroupHeader level={2}>
                <span id={recentId}>{t.recent}</span>
              </GroupHeader>
              <ul className={styles.recentList}>
                {recents.map((document) => (
                  <li key={document.path}>
                    <button
                      type="button"
                      className={styles.recent}
                      onClick={() => void openRecent(document.path)}
                    >
                      {visibleText(document.path)}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </main>
      <PreferencesWindow />
    </>
  );
}

/**
 * The preferences opened without a document (⌘, and the native menu): a
 * page under the bar, as in the window (S4), over the first run, which
 * stays mounted under it, hidden and inert.
 */
function PreferencesWindow() {
  const preferences = usePreferencesRequest();
  return (
    <div className={styles.window} hidden={preferences === undefined}>
      {preferences && <PreferencesBar onClose={() => closeRequest(preferences.id)} />}
      <PreferencesSlot className={styles.page} />
    </div>
  );
}
