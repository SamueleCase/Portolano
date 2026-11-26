import { useEffect } from "react";

import type { AppStatus_Serialize, VaultKind } from "../bindings";
import type { VaultBackend } from "../components/SecretBadge";
import { backgroundControl } from "../design/background/backgroundControl";
import { DeleteConfirm } from "../features/details/DeleteConfirm";
import { usePreferencesRequest } from "../features/preferences/preferencesRequest";
import { PreferencesSlot } from "../features/preferences/PreferencesSlot";
import { useSessionsStore } from "../features/sessions/store";
import { Sidebar } from "../features/tree/Sidebar";
import { useTreeIndex } from "../features/tree/useTreeIndex";
import { useBackendEvents } from "../ipc/events";
import { useWorkspace } from "../state/workspace";
import { DocumentBanner } from "./DocumentBanner";
import styles from "./MainWindow.module.css";
import { Toolbar } from "./Toolbar";
import { useCommandRunner, useShortcuts } from "./useWindowCommands";
import { useWindowActions } from "./windowActions";
import { WorkArea } from "./WorkArea";
import { useWorkTabs } from "./workTabs";

/** The backend of the vault as the badges name it (the memory vault only exists in tests). */
function vaultBackend(kind: VaultKind): VaultBackend {
  return kind === "file" ? "file" : "keychain";
}

/**
 * A session that connects is work in a session: the background calms down
 * (inventario §3.1). A session closed (its tab, its "Chiudi") leaves nothing
 * kept for it.
 */
function useSessionActivity(): void {
  useEffect(
    () =>
      useSessionsStore.subscribe((state, previous) => {
        if (state.sessions.length < previous.sessions.length) {
          useWorkspace.getState().sessionsClosed(state.sessions.map((session) => session.id));
        }
        const connected = state.sessions.some(
          (session) =>
            session.state.state === "connected" &&
            previous.sessions.find((before) => before.id === session.id)?.state.state !==
              "connected",
        );
        if (connected) backgroundControl.noteSessionActivity();
      }),
    [],
  );
}

/**
 * The main window with a document open (handoff, «2a Finestra principale»):
 * bar, banner of the document, index and work area, with the confirmation of
 * a deletion. The native menu and the shortcuts perform the same commands.
 *
 * The preferences are a page of the window (S4, DEC-051.12): while they are
 * open they take the place of the index and the work area, which stay
 * mounted under them, hidden and inert, so that a session or a selection is
 * where it was when they close.
 */
export function MainWindow({ status }: { status: AppStatus_Serialize }) {
  const actions = useWindowActions();
  const index = useTreeIndex().data;
  const tabs = useWorkTabs(index);
  const run = useCommandRunner(actions, tabs);
  const setBanner = useWorkspace((state) => state.setBanner);
  const backend = vaultBackend(status.vault);
  const preferences = usePreferencesRequest() !== undefined;

  useBackendEvents({
    onModifiedExternally: (fileName) => setBanner({ kind: "modified", fileName }),
    onMissing: (fileName) => setBanner({ kind: "missing", fileName }),
    onMenu: run,
  });
  useShortcuts(run);
  useSessionActivity();

  return (
    <>
      <div className={styles.window}>
        <Toolbar documentName={status.document?.fileName ?? ""} />
        <DocumentBanner />
        <div className={styles.stage}>
          <div className={styles.body} inert={preferences}>
            <Sidebar backend={backend} />
            {index ? <WorkArea index={index} backend={backend} /> : <main />}
          </div>
          <PreferencesSlot className={styles.page} hidden={!preferences} />
        </div>
      </div>
      <DeleteConfirm />
    </>
  );
}
