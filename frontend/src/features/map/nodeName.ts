import type { SecretsBadge } from "../../bindings";
import { isConnection } from "../../components/nodeKind";
import type { SecretState, VaultBackend } from "../../components/SecretBadge";
import type { DotState } from "../../components/StatusDot";
import type { TreeRowMeta } from "../../components/TreeRow";
import { rowLabel } from "../tree/rowLabel";
import { summaryHost, type TreeEntry } from "../tree/treeModel";

const secretStates: Record<SecretsBadge, SecretState | undefined> = {
  none: undefined,
  present: "present",
  absent: "absent",
  vaultLocked: "locked",
};

/** What the row of the index shows on its right (inventario §4.19), as the tree reads it. */
function metaOf(entry: TreeEntry, backend: VaultBackend): TreeRowMeta | undefined {
  const { node } = entry;
  if (entry.kind === "folder") return { kind: "descendants", count: node.descendants };
  if (isConnection(entry.kind)) return { kind: "host", host: summaryHost(node.summary) };
  const state = secretStates[node.secrets];
  return entry.kind === "credential" && state !== undefined
    ? { kind: "secret", state, backend }
    : undefined;
}

/**
 * The accessible name of a node of the map: the name of its row in the
 * index (`rowLabel`), «web01, Connessione SSH, web01.example.com,
 * preferito», with the count of a folder, which the map never opens.
 */
export function nodeName(entry: TreeEntry, backend: VaultBackend, session: DotState): string {
  return rowLabel(entry, metaOf(entry, backend), session, false);
}
