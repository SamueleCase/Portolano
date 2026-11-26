import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { type ReactNode, useCallback, useMemo } from "react";

import type { VaultBackend } from "../../components/SecretBadge";
import { classNames } from "../../components/classNames";
import { texts } from "../../i18n/it";
import { appStatusQuery, nodeDetailsQuery, searchQuery } from "../../ipc/queries";
import { useWorkspace } from "../../state/workspace";
import { sessionDot } from "../sessions/sessionState";
import { useSessionsStore } from "../sessions/store";
import { ancestorsOf, type TreeIndex } from "../tree/treeModel";
import { useDebounced } from "../tree/useDebounced";
import { linksOf } from "./mapLinks";
import { MapView } from "./MapView";
import styles from "./MapView.module.css";
import { nodeName } from "./nodeName";
import { buildScene } from "./scene";
import type { MapPreview } from "./sceneTypes";

/** The pause of the typing the search of the bar waits for (the index waits as long). */
const SEARCH_DELAY_MS = 150;

/**
 * What the search of the bar found, as the index has it: the same query of
 * the backend, the same pause; `null` without a search.
 */
function useFound(): ReadonlySet<string> | null {
  const query = useWorkspace((state) => state.query);
  const typed = useDebounced(query.trim(), SEARCH_DELAY_MS);
  const searched = query.trim() === "" ? "" : typed;
  const search = useQuery({
    ...searchQuery(searched),
    enabled: searched !== "",
    placeholderData: keepPreviousData,
  });
  return useMemo(
    () => (searched === "" ? null : new Set(search.data ?? [])),
    [searched, search.data],
  );
}

/**
 * Selects node `id` from the map as the index would: its folders open in
 * the index, so that its row shows selected, and the focus stays on the map.
 */
function useSelectFromMap(index: TreeIndex): (id: string) => void {
  return useCallback(
    (id: string) => {
      const workspace = useWorkspace.getState();
      workspace.select(id);
      const open = new Set([...(workspace.expanded ?? []), ...ancestorsOf(index, id)]);
      workspace.setExpanded([...open]);
    },
    [index],
  );
}

export interface OrbitMapProps {
  index: TreeIndex;
  backend: VaultBackend;
  /** Under the map, in the room it leaves: the strip of «Mostra comando» (S12, phase 5). */
  footer?: ReactNode | undefined;
  /** The dashed nodes and lines of another screen: a preview (phase 6), the problems (phase 7a). */
  preview?: MapPreview | undefined;
  className?: string | undefined;
}

/**
 * The orbit map of the main window (handoff, «La carta a orbite»): the
 * folder of the selected node at the centre, its elements in orbit, the
 * route and the credential as lines. It follows the selection of the index
 * (the same state) and a click on a node changes it; the search of the bar
 * fades what it did not find (S8), a credential selected fades who does not
 * use it (S10). The index stays the whole navigation: the map is one way
 * more.
 */
export function OrbitMap({ index, backend, footer, preview, className }: OrbitMapProps) {
  const selectedId = useWorkspace((state) => state.selectedId);
  const details = useQuery({
    ...nodeDetailsQuery(selectedId ?? ""),
    enabled: selectedId !== null,
  });
  const documentName = useQuery(appStatusQuery).data?.document?.fileName ?? "";
  const sessions = useSessionsStore((state) => state.sessions);
  const found = useFound();
  const onSelect = useSelectFromMap(index);

  const shownDetails =
    selectedId !== null && details.data?.id === selectedId ? details.data : undefined;
  const scene = useMemo(
    () =>
      buildScene({
        index,
        selectedId,
        links: linksOf(shownDetails),
        found,
        documentName,
        preview,
      }),
    [index, selectedId, shownDetails, found, documentName, preview],
  );
  const nameOf = useCallback(
    (id: string) => {
      const entry = index.entries.get(id);
      const session = sessions.find((candidate) => candidate.nodeId === id);
      return entry ? nodeName(entry, backend, session ? sessionDot(session.state) : "idle") : id;
    },
    [index, sessions, backend],
  );

  return (
    <section aria-label={texts.tree.label} className={classNames(styles.region, className)}>
      <MapView scene={scene} nameOf={nameOf} onSelect={onSelect} label={texts.tree.label} />
      {footer}
    </section>
  );
}
