import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  type ChosenFile,
  commands,
  type DeleteOptionsInput_Deserialize,
  type DocumentSource,
  type ImportAnswerInput_Deserialize,
  type ImportOptionsInput_Deserialize,
  type InterfacePreferences,
  type NewNodeInput_Deserialize,
  type NodeEditInput_Deserialize,
  type PlacementInput,
  type SecretSlotInput,
} from "../bindings";
import { queryKeys } from "./keys";
import { useCommandMutation, useSecretMutation } from "./mutation";
import { type IpcResult, unwrap } from "./result";

/**
 * The commands that change something, as TanStack Query mutations that make
 * the data they change stale. The backend also sends `document-changed`
 * after every save (`events.ts`), which covers the changes made by menus
 * and other windows.
 *
 * The mutations whose arguments can carry a secret (a node with its
 * passwords, a password, a master password, the answers of an import) use
 * `useSecretMutation`: the secret never becomes a variable of Query.
 */

/** What a change of document makes stale. */
const documentSwitch = [
  queryKeys.appStatus,
  queryKeys.recentDocuments,
  queryKeys.document,
  queryKeys.vault,
] as const;

/**
 * The key of opening and creating a document: the window watches it to show
 * the loading while the first run waits for the document (DEC-051.7).
 */
export const documentSwitchKey = ["documentSwitch"] as const;

/** A switch of document: pending until what it makes stale is fetched again. */
function useDocumentSwitch<A>(run: (args: A) => Promise<IpcResult<unknown>>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: documentSwitchKey,
    mutationFn: async (args: A) => unwrap(await run(args)),
    onSuccess: () =>
      Promise.all(documentSwitch.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
}

export const useOpenDocument = () =>
  useDocumentSwitch((source: DocumentSource) => commands.openDocument(source));

export const useCreateDocument = () =>
  useDocumentSwitch(({ source, name }: { source: DocumentSource; name: string }) =>
    commands.createDocument(source, name),
  );

/** The key of "Ricarica": the editor watches it to end its notice (DEC-043.7). */
export const reloadDocumentKey = ["reloadDocument"] as const;

export const useReloadDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: reloadDocumentKey,
    mutationFn: async () => unwrap(await commands.reloadDocument()),
    // Awaited: "Ricarica" succeeds once the document has been read again.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.document }),
  });
};

export const useCloseDocument = () =>
  useCommandMutation(() => commands.closeDocument(), documentSwitch);

/**
 * The key of choosing the file of a document in the native dialog: the
 * loading reads there the name of the file being opened or created.
 */
export const documentChoiceKey = ["documentChoice"] as const;

/** A native dialog of a document file: it changes nothing, so nothing turns stale. */
function useDocumentChoice(run: () => Promise<IpcResult<ChosenFile | null>>) {
  return useMutation({
    mutationKey: documentChoiceKey,
    mutationFn: async () => unwrap(await run()),
  });
}

export const useChooseDocument = () => useDocumentChoice(() => commands.chooseDocument());

export const useChooseNewDocument = () => useDocumentChoice(() => commands.chooseNewDocument());

export const useAddNode = () =>
  useSecretMutation(
    (node: NewNodeInput_Deserialize) => commands.addNode(node),
    [queryKeys.document],
  );

export const useEditNode = () =>
  useSecretMutation(
    ({ id, edit }: { id: string; edit: NodeEditInput_Deserialize }) => commands.editNode(id, edit),
    [queryKeys.document],
  );

export const useMoveNode = () =>
  useCommandMutation(
    ({
      id,
      destination,
      placement,
    }: {
      id: string;
      destination: string | null;
      placement: PlacementInput;
    }) => commands.moveNode(id, destination, placement),
    [queryKeys.document],
  );

export const useDuplicateNode = () =>
  useCommandMutation((id: string) => commands.duplicateNode(id), [queryKeys.document]);

/** What deleting a node would remove: read on demand, changes nothing. */
export const usePreviewDelete = () =>
  useCommandMutation((id: string) => commands.previewDelete(id), []);

export const useDeleteNode = () =>
  useCommandMutation(
    ({ id, options }: { id: string; options: DeleteOptionsInput_Deserialize }) =>
      commands.deleteNode(id, options),
    [queryKeys.document],
  );

export const useUndoDelete = () =>
  useCommandMutation((undoId: string) => commands.undoDelete(undoId), [queryKeys.document]);

export const useSetSecret = () =>
  useSecretMutation(
    ({ id, slot, value }: { id: string; slot: SecretSlotInput; value: string }) =>
      commands.setSecret(id, slot, value),
    [queryKeys.document],
  );

export const useClearSecret = () =>
  useCommandMutation(
    ({ id, slot }: { id: string; slot: SecretSlotInput }) => commands.clearSecret(id, slot),
    [queryKeys.document],
  );

/** What a change of the vault makes stale: its state and every secret state. */
const vaultChange = [queryKeys.vault, queryKeys.document] as const;

export const useUnlockVault = () =>
  useSecretMutation((masterPassword: string) => commands.unlockVault(masterPassword), vaultChange);

export const useCreateFileVault = () =>
  useSecretMutation(
    (masterPassword: string) => commands.createFileVault(masterPassword),
    vaultChange,
  );

export const useLockVault = () => useCommandMutation(() => commands.lockVault(), vaultChange);

export const useChooseImportFile = () => useCommandMutation(() => commands.chooseImportFile(), []);

/** What importing would do, and the passwords to ask: changes nothing. */
export const useImportPreview = () =>
  useCommandMutation(
    (options: ImportOptionsInput_Deserialize) => commands.importPreview(options),
    [],
  );

export const useImportApply = () =>
  useSecretMutation(
    ({
      options,
      answers,
    }: {
      options: ImportOptionsInput_Deserialize;
      answers: ImportAnswerInput_Deserialize[];
    }) => commands.importApply(options, answers),
    [queryKeys.document],
  );

export const useSaveImportReport = () => useCommandMutation(() => commands.saveImportReport(), []);

/** What a change of the configuration makes stale: the vault may change too. */
const configChange = [
  queryKeys.config,
  queryKeys.appStatus,
  queryKeys.vault,
  queryKeys.document,
] as const;

export const useConfigSet = () =>
  useCommandMutation(
    ({ key, value }: { key: string; value: string }) => commands.configSet(key, value),
    configChange,
  );

export const useConfigReset = () =>
  useCommandMutation((key: string) => commands.configReset(key), configChange);

export const useChooseConfigFile = () =>
  useCommandMutation((key: string) => commands.chooseConfigFile(key), configChange);

export const useUiPrefsSet = () =>
  useCommandMutation(
    (preferences: InterfacePreferences) => commands.uiPrefsSet(preferences),
    [queryKeys.uiPreferences, queryKeys.appStatus],
  );

export const useChooseIconFile = () => useCommandMutation(() => commands.chooseIconFile(), []);

/** Asks for a private key file; the path goes into the editor (DEC-031.4). */
export const useChooseKeyFile = () => useCommandMutation(() => commands.chooseKeyFile(), []);

export const useAddIcon = () =>
  useCommandMutation(() => commands.addIcon(), [queryKeys.customIcons]);
