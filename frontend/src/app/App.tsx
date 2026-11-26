import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import { ToastViewport } from "../components/ToastViewport";
import { visibleText } from "../components/visibleText";
import { BackgroundCanvas } from "../design/background/BackgroundCanvas";
import { FirstRun } from "../features/first-run/FirstRun";
import { SessionServicesContext } from "../features/sessions/sessionServices";
import { useSessionEndedEvents } from "../features/sessions/useSessionEndedEvents";
import { texts } from "../i18n/it";
import { presentFailure } from "../ipc/errors";
import type { SessionTransport } from "../ipc/sessions";
import { useToasts } from "../state/toasts";
import styles from "./App.module.css";
import { FeatureHost } from "./FeatureHost";
import { featureRegistry } from "./featureRegistry";
import { type FeatureRegistry, FeatureRegistryContext } from "./features";
import { useFocusBack, useLoadingShown } from "./loadingDelay";
import { LoadingScreen } from "./LoadingScreen";
import { MainWindow } from "./MainWindow";
import { appSessionTransport } from "./sessionTransport";
import { useAppearance } from "./useAppearance";
import { useDocumentOpening, useStartup } from "./useStartup";
import { useWindowActionsValue, WindowActionsContext } from "./windowActions";
import { createWindowServices, WindowServicesContext } from "./windowServices";

interface AppProps {
  queryClient: QueryClient;
  /** The transport of the sessions: the one of Tauri unless a test gives another. */
  transport?: SessionTransport;
  /** The functions of the hook points: those of the app unless a test gives others. */
  features?: FeatureRegistry;
}

/** The root of the interface: the providers, then the window. */
export function App({
  queryClient,
  transport = appSessionTransport,
  features = featureRegistry,
}: AppProps) {
  const [services] = useState(() =>
    createWindowServices(transport, queryClient, {
      canReadyVault: (dialog) => features[dialog] !== undefined,
    }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <FeatureRegistryContext value={features}>
        <WindowServicesContext value={services}>
          <SessionServicesContext value={services.sessions}>
            <Shell />
          </SessionServicesContext>
        </WindowServicesContext>
      </FeatureRegistryContext>
    </QueryClientProvider>
  );
}

/**
 * The first run, and the loading over it while a document it opens or
 * creates takes over `LOADING_DELAY_MS` (DEC-051.7). The first run stays
 * mounted under the loading, hidden: its command is still running, and if
 * it fails the first run comes back as it was, the focus where it was.
 */
function FirstRunView() {
  const opening = useDocumentOpening();
  const shown = useLoadingShown(opening !== null);
  useFocusBack(opening !== null, shown);
  return (
    <>
      {shown && opening && <LoadingScreen value={opening.progress} fileName={opening.fileName} />}
      <div className={shown ? undefined : styles.uncovered} hidden={shown}>
        <FirstRun />
      </div>
    </>
  );
}

/**
 * The window over the animated background: the loading (only past
 * `LOADING_DELAY_MS`), the first run without a document, or the main window; the toasts and the functions of the hook
 * points over them, all with the actions of the window.
 */
function Shell() {
  const actions = useWindowActionsValue();
  useAppearance();
  useSessionEndedEvents();
  const startup = useStartup();
  const loadingShown = useLoadingShown(startup.view === "loading");
  const toasts = useToasts((state) => state.toasts);
  const dismiss = useToasts((state) => state.dismiss);

  return (
    <WindowActionsContext value={actions}>
      <BackgroundCanvas />
      {startup.view === "loading" && loadingShown && (
        <LoadingScreen value={startup.progress} fileName={startup.fileName} />
      )}
      {startup.view === "failed" && (
        <p className={styles.status} role="alert">
          {texts.app.startFailed}: {visibleText(presentFailure(startup.error).message)}
        </p>
      )}
      {startup.view === "firstRun" && <FirstRunView />}
      {startup.view === "document" && <MainWindow status={startup.status} />}
      <FeatureHost />
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </WindowActionsContext>
  );
}
