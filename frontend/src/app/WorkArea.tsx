import { type ComponentProps, type RefObject, useEffect, useRef } from "react";

import { GlassPanel } from "../components/GlassPanel";
import type { VaultBackend } from "../components/SecretBadge";
import { tabElementId } from "../components/tabIds";
import { Tabs } from "../components/Tabs";
import { backgroundControl } from "../design/background/backgroundControl";
import { EmptyDocument } from "../features/first-run/EmptyDocument";
import { OrbitMap } from "../features/map/OrbitMap";
import { type Session, useSessionsStore } from "../features/sessions/store";
import type { TreeIndex } from "../features/tree/treeModel";
import { useGoToNode } from "../features/tree/useGoToNode";
import { texts } from "../i18n/it";
import { DETAIL_TAB, useWorkspace, VALIDATION_TAB } from "../state/workspace";
import { DetailCard } from "./DetailCard";
import { useFeatures } from "./features";
import { useFirstEntrance } from "./firstEntrance";
import { SessionTab } from "./SessionTab";
import styles from "./WorkArea.module.css";
import { useWindowActions } from "./windowActions";
import { useWindowLayout } from "./windowLayout";
import { useWorkTabs } from "./workTabs";

const PANEL = "work-panel";

/** The row of the tabs, the third to come in, the first time it shows. */
function TabRow({
  seenRef,
  ...tabs
}: ComponentProps<typeof Tabs> & { seenRef: RefObject<boolean> }) {
  const { ref, motion } = useFirstEntrance<HTMLDivElement>(seenRef, 2);
  return (
    <div ref={ref} {...motion}>
      <Tabs {...tabs} />
    </div>
  );
}

interface WorkAreaProps {
  index: TreeIndex;
  backend: VaultBackend;
}

/**
 * The work area (handoff, «2a Finestra principale», S1, S3, S13): the centre
 * and the right column of the window. With the detail in front, the orbit
 * map and the detail card; with a session or the validation in
 * front, the two columns together. The row of the tabs shows only while
 * there is a session or the validation (DEC-051.14). An empty document has
 * its empty state beside the empty orbits of the map (S9).
 */
export function WorkArea({ index, backend }: WorkAreaProps) {
  const tabs = useWorkTabs(index);
  const activeTab = useWorkspace((state) => state.activeTab);
  const showTab = useWorkspace((state) => state.showTab);
  const selectedId = useWorkspace((state) => state.selectedId);
  const sessions = useSessionsStore((state) => state.sessions);
  const summaries = useWorkspace((state) => state.sessionSummaries);
  const { closeTab } = useWindowActions();
  const Validation = useFeatures().validation;
  const goToNode = useGoToNode();
  const layout = useWindowLayout();
  // What has already come in: the area stays mounted, the row and the card do not.
  const tabRowSeen = useRef(false);
  const cardSeen = useRef(false);

  // A tab that went away (a session closed from its own header) leaves the detail in front.
  const active = tabs.some((tab) => tab.id === activeTab) ? activeTab : DETAIL_TAB;
  const session: Session | undefined = sessions.find((candidate) => candidate.id === active);
  const tabbed = tabs.some((tab) => tab.kind !== "detail");

  // The background calms down while a session is in front (inventario §3.1).
  useEffect(() => {
    backgroundControl.setSessionTabActive(session !== undefined);
  }, [session]);
  useEffect(() => () => backgroundControl.setSessionTabActive(false), []);

  if (tabs.length === 0) {
    // The empty document (S9): its text on the left, the empty orbits on the right.
    return (
      <main className={styles.area} data-layout={layout}>
        <div className={styles.empty}>
          <div className={styles.emptyText}>
            <EmptyDocument backend={backend} />
          </div>
          <OrbitMap index={index} backend={backend} className={styles.map} />
        </div>
      </main>
    );
  }

  const selected = selectedId === null ? undefined : index.entries.get(selectedId);
  const panel = tabbed
    ? { role: "tabpanel", "aria-labelledby": tabElementId(PANEL, active) }
    : undefined;
  return (
    <main className={styles.area} aria-label={texts.app.work.panel} data-layout={layout}>
      {tabbed && (
        <TabRow
          seenRef={tabRowSeen}
          tabs={tabs}
          selectedId={active}
          onSelect={showTab}
          onClose={closeTab}
          panelId={PANEL}
        />
      )}
      <div id={PANEL} {...panel} className={styles.panel}>
        {session ? (
          <SessionTab
            key={session.id}
            session={session}
            entry={index.entries.get(session.nodeId)}
            summary={summaries[session.id] ?? ""}
          />
        ) : active === VALIDATION_TAB && Validation ? (
          <GlassPanel className={styles.validation}>
            <Validation onGoToNode={goToNode} />
          </GlassPanel>
        ) : (
          <div className={styles.columns}>
            <OrbitMap index={index} backend={backend} className={styles.map} />
            <DetailCard selected={selected} backend={backend} seenRef={cardSeen} />
          </div>
        )}
      </div>
    </main>
  );
}
