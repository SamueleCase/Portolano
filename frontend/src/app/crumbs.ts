import { ancestorsOf, type TreeIndex } from "../features/tree/treeModel";

/** A step of the path of the bar: an id for React, the name as the document has it. */
export interface Crumb {
  id: string;
  name: string;
}

/** The document, the folders that hold the selection from the root down, the selection. */
export function crumbsOf(
  documentName: string,
  index: TreeIndex | undefined,
  selectedId: string | null,
): Crumb[] {
  const document = { id: "document", name: documentName };
  const selected = selectedId === null ? undefined : index?.entries.get(selectedId);
  if (!index || !selected) return [document];
  const folders = ancestorsOf(index, selected.node.id)
    .reverse()
    .map((id) => ({ id, name: index.entries.get(id)?.node.name ?? "" }));
  return [document, ...folders, { id: selected.node.id, name: selected.node.name }];
}
