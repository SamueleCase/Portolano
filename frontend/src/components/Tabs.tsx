import { type KeyboardEvent, useEffect, useRef } from "react";

import { interpolate, plural } from "../i18n/format";
import { texts } from "../i18n/it";
import { classNames } from "./classNames";
import { type DotState, StatusDot } from "./StatusDot";
import { tabElementId } from "./tabIds";
import styles from "./Tabs.module.css";
import { visibleText } from "./visibleText";

/**
 * The kinds of work tab (inventario §4.8). The session kinds follow the
 * session model of SPEC-UI §5.1, so an embedded RDP panel is one more kind.
 */
export type WorkTabKind = "detail" | "validation" | "ssh" | "rdp" | "external";

/** A tab of the work area. */
export interface WorkTab {
  id: string;
  kind: WorkTabKind;
  /** The node name (untrusted) or "Validazione". */
  title: string;
  dot: DotState;
  /** The detail tab cannot be closed. */
  closable: boolean;
  /** The number of problems, for the validation tab. */
  problems?: number;
}

interface TabsProps {
  label?: string;
  tabs: readonly WorkTab[];
  selectedId: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  /** The id of the panel the tabs control. */
  panelId: string;
}

/**
 * The states a session tab also writes in words, beside its dot: the dot of a
 * failure and the dot of a connection differ only in a color that some users
 * cannot tell apart (SPEC-UI §1.6). The dot already names it for assistive
 * technologies.
 */
const SPOKEN_STATES: ReadonlySet<DotState> = new Set(["connecting", "failed"]);

function kindLabel(tab: WorkTab): string {
  if (tab.kind === "validation") {
    return plural(tab.problems ?? 0, texts.components.tabs.problems);
  }
  return texts.components.tabs.kinds[tab.kind];
}

/**
 * The row of the tabs of the work area (handoff, S1, S3, S13): pills with
 * the dot of their state, the one in front on the surface. A `tablist` where
 * the arrows move and select, Delete closes the focused tab, and "×" closes
 * with the pointer.
 */
export function Tabs({
  label = texts.components.tabs.label,
  tabs,
  selectedId,
  onSelect,
  onClose,
  panelId,
}: TabsProps) {
  const elements = useRef(new Map<string, HTMLButtonElement>());
  // The tab closed with Delete: once the parent has removed it, the focus
  // goes to the tab it selected instead of being lost with the element.
  const closed = useRef<string | undefined>(undefined);

  useEffect(() => {
    const id = closed.current;
    if (id === undefined || tabs.some((tab) => tab.id === id)) return;
    closed.current = undefined;
    elements.current.get(selectedId)?.focus();
  }, [tabs, selectedId]);

  const keyDown = (event: KeyboardEvent, index: number) => {
    const tab = tabs[index];
    if ((event.key === "Delete" || event.key === "Backspace") && tab?.closable) {
      event.preventDefault();
      closed.current = tab.id;
      onClose(tab.id);
      return;
    }
    const target = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    const next = target === undefined ? undefined : tabs[target];
    if (!next) return;
    event.preventDefault();
    onSelect(next.id);
    elements.current.get(next.id)?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className={styles.bar}>
      {tabs.map((tab, index) => {
        const selected = tab.id === selectedId;
        const title = visibleText(tab.title);
        return (
          <div
            key={tab.id}
            role="presentation"
            className={classNames(
              styles.tab,
              selected && styles.selected,
              tab.closable && styles.closable,
            )}
          >
            <button
              ref={(element) => {
                if (element) elements.current.set(tab.id, element);
                else elements.current.delete(tab.id);
              }}
              id={tabElementId(panelId, tab.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              aria-keyshortcuts={tab.closable ? "Delete" : undefined}
              tabIndex={selected ? 0 : -1}
              className={styles.trigger}
              onClick={() => onSelect(tab.id)}
              onKeyDown={(event) => keyDown(event, index)}
            >
              <StatusDot
                state={tab.dot}
                decorative={tab.kind === "detail" || tab.kind === "validation"}
              />{" "}
              <span className={styles.title}>{title}</span>{" "}
              <span className={styles.kind}>{kindLabel(tab)}</span>
              {SPOKEN_STATES.has(tab.dot) && (
                <span className={styles.kind} aria-hidden="true">
                  {texts.components.statusDot[tab.dot].toLowerCase()}
                </span>
              )}
            </button>
            {tab.closable && (
              // Only for the pointer: a `tablist` may contain only tabs, and
              // the keyboard closes the focused tab with Delete.
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                className={styles.close}
                title={interpolate(texts.components.tabs.close, { name: title })}
                onClick={() => onClose(tab.id)}
              >
                ×
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
