import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { useWindowActions } from "../../app/windowActions";
import { FilterChip } from "../../components/FilterChip";
import { GlassPanel } from "../../components/GlassPanel";
import type { VaultBackend } from "../../components/SecretBadge";
import { classNames } from "../../components/classNames";
import { visibleText } from "../../components/visibleText";
import { entrance } from "../../design/motion/sequence";
import { interpolate } from "../../i18n/format";
import { texts } from "../../i18n/it";
import { presentFailure } from "../../ipc/errors";
import { searchQuery } from "../../ipc/queries";
import { type TreeFilter, useWorkspace } from "../../state/workspace";
import { MoveToDialog } from "./MoveToDialog";
import { NodeContextMenu } from "./NodeContextMenu";
import { NodeTree } from "./NodeTree";
import styles from "./Sidebar.module.css";
import { SidebarTools } from "./SidebarTools";
import { TreeSkeleton } from "./TreeSkeleton";
import { nodeCount, visibleIds } from "./treeModel";
import { useDebounced } from "./useDebounced";
import { useTreeIndex } from "./useTreeIndex";
import { VaultFooter } from "./VaultFooter";

const FILTERS: readonly TreeFilter[] = ["all", "ssh", "rdp", "credentials", "favorites"];

/** How long the search waits for the typing to pause. */
const SEARCH_DELAY_MS = 150;

/**
 * The index (handoff, «Scheda del menu», DEC-051.10): the card of the menu
 * with the filters, the numbered tree with its context menu and empty
 * states, the footer of the vault with "Valida" and "Preferenze". It shows
 * what the search of the bar (`SearchField`: name, host, tag, by the backend)
 * finds once the typing pauses.
 */
export function Sidebar({ backend }: { backend: VaultBackend }) {
  const t = texts.tree;
  const actions = useWindowActions();
  const tree = useTreeIndex();
  const query = useWorkspace((state) => state.query);
  const filter = useWorkspace((state) => state.filter);
  const setFilter = useWorkspace((state) => state.setFilter);
  const [menu, setMenu] = useState<{ id: string; position: { x: number; y: number } }>();
  const [moving, setMoving] = useState<string>();

  // The backend searches once the user pauses typing.
  const typed = useDebounced(query.trim(), SEARCH_DELAY_MS);
  // An empty search shows the whole tree at once.
  const searched = query.trim() === "" ? "" : typed;
  const searching = searched !== "";
  const search = useQuery({
    ...searchQuery(searched),
    enabled: searching,
    placeholderData: keepPreviousData,
  });
  const found = useMemo(
    () => (searching && search.data ? new Set(search.data) : null),
    [searching, search.data],
  );
  const index = tree.data;
  const visible = useMemo(
    () => (index ? visibleIds(index, filter, searching ? (found ?? new Set()) : null) : null),
    [index, filter, searching, found],
  );

  const menuEntry = menu && index?.entries.get(menu.id);
  // The second to come in, after the bar (handoff, «Ingresso in sequenza»).
  const motion = entrance(1);

  return (
    <GlassPanel
      as="aside"
      variant="menu"
      spotlight
      aria-label={t.sidebar}
      {...motion}
      className={classNames(styles.sidebar, motion.className)}
    >
      <div role="group" aria-label={t.filters.label} className={styles.filters}>
        {FILTERS.map((option) => (
          <FilterChip
            key={option}
            active={filter === option}
            onToggle={() => setFilter(option)}
            {...(option === "favorites" && { label: t.filters.favoritesLabel })}
          >
            {t.filters[option]}
          </FilterChip>
        ))}
      </div>
      <div className={styles.body}>
        {index === undefined ? (
          <TreeSkeleton />
        ) : index.rootIds.length === 0 ? (
          <p className={styles.empty}>{t.empty}</p>
        ) : searching && search.isError ? (
          <p className={styles.empty} role="alert">
            {interpolate(t.searchFailed, {
              message: visibleText(presentFailure(search.error).message),
            })}
          </p>
        ) : visible !== null && visible.size === 0 ? (
          <p className={styles.empty} role="status">
            {searching ? t.noResults : t.noFilterResults}
          </p>
        ) : (
          <NodeTree
            index={index}
            visible={visible}
            query={searched}
            backend={backend}
            onConnect={actions.connect}
            onMove={actions.move}
            onMoveBy={(id, step) => actions.moveBy(id, step, visible)}
            onContextMenu={(id, position) => setMenu({ id, position })}
          />
        )}
      </div>
      <div className={styles.foot}>
        <VaultFooter nodeCount={index ? nodeCount(index) : undefined}>
          <SidebarTools />
        </VaultFooter>
      </div>
      {menu && index && menuEntry && (
        <NodeContextMenu
          entry={menuEntry}
          index={index}
          visible={visible}
          position={menu.position}
          onMoveTo={setMoving}
          onClose={() => setMenu(undefined)}
        />
      )}
      {index && <MoveToDialog index={index} id={moving} onClose={() => setMoving(undefined)} />}
    </GlassPanel>
  );
}
