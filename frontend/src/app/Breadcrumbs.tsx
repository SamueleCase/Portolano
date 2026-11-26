import { visibleText } from "../components/visibleText";
import { useTreeIndex } from "../features/tree/useTreeIndex";
import { texts } from "../i18n/it";
import { useWorkspace } from "../state/workspace";
import styles from "./Breadcrumbs.module.css";
import { crumbsOf } from "./crumbs";

/**
 * Where the selection is (handoff, «2a Finestra principale»): the document,
 * its folders and the node, the last in bold. The names come from the
 * document and are made visible (DEC-024). The whole path drags the window,
 * as the bar around it.
 */
export function Breadcrumbs({ documentName }: { documentName: string }) {
  const index = useTreeIndex().data;
  const selectedId = useWorkspace((state) => state.selectedId);
  const crumbs = crumbsOf(documentName, index, selectedId);
  return (
    <nav
      aria-label={texts.editor.general.position}
      className={styles.crumbs}
      data-tauri-drag-region=""
    >
      <ol className={styles.list} data-tauri-drag-region="">
        {crumbs.map((crumb, position) => {
          const last = position === crumbs.length - 1;
          return (
            <li
              key={crumb.id}
              className={last ? styles.current : styles.crumb}
              aria-current={last ? "location" : undefined}
              data-tauri-drag-region=""
            >
              {position > 0 && (
                <span className={styles.separator} aria-hidden="true" data-tauri-drag-region="">
                  {texts.paths.separator}
                </span>
              )}
              <span className={styles.name} data-tauri-drag-region="">
                {visibleText(crumb.name)}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
