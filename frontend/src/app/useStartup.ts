import { useIsFetching, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import {
  type AppStatus_Serialize,
  type ChosenFile,
  commands,
  type DocumentSource,
} from "../bindings";
import { queryKeys } from "../ipc/keys";
import { documentChoiceKey, documentSwitchKey } from "../ipc/mutations";
import { appStatusQuery } from "../ipc/queries";
import { IpcFailure, type IpcError, unwrap } from "../ipc/result";
import { interpolate } from "../i18n/format";
import { texts } from "../i18n/it";
import { showToast } from "../state/toasts";
import { reportFailure } from "./failures";

/** What the window shows. */
export type StartupView =
  | { view: "loading"; progress: number; fileName: string | null }
  | { view: "failed"; error: unknown }
  | { view: "firstRun"; status: AppStatus_Serialize }
  | { view: "document"; status: AppStatus_Serialize };

/**
 * The documents to try at startup, in order: the one opened last, then the
 * default one of the configuration (DEC-041.7), those whose file exists;
 * none means the first run (inventario §5.12: the first run appears when
 * there is no document).
 */
export function startupSources(status: AppStatus_Serialize): DocumentSource[] {
  const sources: DocumentSource[] = [];
  if (status.lastDocument?.exists) sources.push({ kind: "recent", path: status.lastDocument.path });
  const lastIsDefault = status.lastDocument?.path === status.defaultDocument.path;
  if (status.defaultDocument.exists && !(lastIsDefault && sources.length > 0)) {
    sources.push({ kind: "default" });
  }
  return sources;
}

/**
 * How far the startup is: the steps done of `STARTUP_STEPS`, and the file
 * being opened once the status names it.
 */
interface StartupProgress {
  steps: number;
  fileName: string | null;
}

/**
 * The steps of the startup the loading counts (DEC-051.7), all of the
 * frontend: the status of the app, the opening of the document, the status
 * after it, which shows the window. The backend gives no progress of its
 * own, so the counter moves only between the steps.
 */
const STARTUP_STEPS = 3;

/** The file name at the end of `path`. */
function fileNameOf(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** The file of a startup source: the startup tries only these two kinds. */
function sourceFile(source: DocumentSource, status: AppStatus_Serialize): string | null {
  if (source.kind === "recent") return fileNameOf(source.path);
  if (source.kind === "default") return fileNameOf(status.defaultDocument.path);
  return null;
}

/**
 * The opening of the document at startup, once: the backend starts with none
 * open. The first source that opens wins. The failure of an earlier one is
 * kept, to say why another document opened (DEC-041.7); if none opens, the
 * last failure is shown and the window goes on to the first run. `report`
 * hears each step done and the file being opened.
 */
async function openAtStartup(
  report: (progress: StartupProgress) => void,
): Promise<{ failure: IpcError | null; opened: boolean }> {
  const status = unwrap(await commands.appStatus());
  if (status.document !== null) {
    report({ steps: 2, fileName: status.document.fileName });
    return { failure: null, opened: true };
  }
  let failure: IpcError | null = null;
  let fileName: string | null = null;
  for (const source of startupSources(status)) {
    fileName = sourceFile(source, status);
    report({ steps: 1, fileName });
    const result = await commands.openDocument(source);
    if (result.status === "ok") {
      report({ steps: 2, fileName });
      return { failure, opened: true };
    }
    failure = result.error;
  }
  report({ steps: 2, fileName });
  return { failure, opened: false };
}

/** The status of the app, after the opening of the document at startup. */
export function useStartup(): StartupView {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState<StartupProgress>({ steps: 0, fileName: null });
  const startup = useQuery({
    queryKey: ["startup"],
    queryFn: () => openAtStartup(setProgress),
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const status = useQuery({ ...appStatusQuery, enabled: startup.isSuccess });
  const failure = startup.data?.failure ?? null;
  const opened = startup.data?.opened ?? false;

  useEffect(() => {
    if (failure === null) return;
    if (opened) {
      // The last document did not open: the default one did instead.
      showToast({
        kind: "info",
        text: interpolate(texts.app.toasts.fellBack, { message: failure.message }),
      });
    } else {
      reportFailure(new IpcFailure(failure), queryClient);
    }
  }, [failure, opened, queryClient]);

  if (startup.isError) return { view: "failed", error: startup.error };
  // A refetch that fails later leaves the window as it is: only missing data fails it.
  if (status.data === undefined) {
    if (status.isError) return { view: "failed", error: status.error };
    const value = Math.round((progress.steps * 100) / STARTUP_STEPS);
    return { view: "loading", progress: value, fileName: progress.fileName };
  }
  return status.data.document === null
    ? { view: "firstRun", status: status.data }
    : { view: "document", status: status.data };
}

/** What opening (a source) or creating (a source and a name) a document receives. */
type SwitchVariables = DocumentSource | { source: DocumentSource; name: string };

/**
 * The file a switch of document opens: a recent document names it in its
 * source; a chosen one was named by the native dialog, whose answer
 * (`ChosenFile`) is the last choice made.
 */
function switchFile(
  variables: SwitchVariables | undefined,
  chosen: ChosenFile | null | undefined,
): string | null {
  if (variables === undefined) return null;
  const source = "source" in variables ? variables.source : variables;
  if (source.kind === "recent") return fileNameOf(source.path);
  return source.kind === "chosen" ? (chosen?.fileName ?? null) : null;
}

/** What the loading of a document opened from the first run shows. */
export interface DocumentOpening {
  progress: number;
  fileName: string | null;
}

/**
 * The loading of a document opened or created from the first run
 * (DEC-051.7), while its command is pending; `null` with none. Its steps
 * are the frontend's: the opening, then the status of the app, which the
 * switch makes stale only once the document is open, and which shows the
 * window.
 */
export function useDocumentOpening(): DocumentOpening | null {
  const pending = useMutationState({
    filters: { mutationKey: documentSwitchKey, status: "pending" },
    // The variables of the mutations under this key (`ipc/mutations.ts`).
    select: (mutation) => mutation.state.variables as SwitchVariables | undefined,
  });
  // The answers of the native dialogs, in the order they came.
  const choices = useMutationState({
    filters: { mutationKey: documentChoiceKey, status: "success" },
    select: (mutation) => mutation.state.data as ChosenFile | null | undefined,
  });
  const statusRefreshing = useIsFetching({ queryKey: queryKeys.appStatus }) > 0;
  if (pending.length === 0) return null;
  return {
    progress: statusRefreshing ? 50 : 0,
    fileName: switchFile(pending.at(-1), choices.at(-1)),
  };
}
