import { classNames } from "../../components/classNames";
import { entrance } from "../../design/motion/sequence";
import { texts } from "../../i18n/it";
import styles from "./MapView.module.css";
import type { LegendEntry } from "./sceneTypes";

const names: Record<LegendEntry, string> = {
  ssh: texts.tree.filters.ssh,
  rdp: texts.tree.filters.rdp,
  route: texts.components.route.label,
  credential: texts.map.legend.credential,
  folderCredential: texts.map.legend.folderCredential,
  usage: texts.map.legend.usage,
};

/**
 * The legend, down on the left, with the entries the map shows now: the
 * dots of the kinds by systems, on one line (3b), a stroke for each kind of line. It
 * explains the drawing, which is hidden from the screen readers: so is it.
 */
export function MapLegend({ entries, row }: { entries: readonly LegendEntry[]; row: boolean }) {
  if (entries.length === 0) return null;
  const motion = entrance(7);
  return (
    <ul
      className={classNames(styles.legend, motion.className)}
      style={motion.style}
      aria-hidden="true"
      data-row={row ? "" : undefined}
    >
      {entries.map((entry) => (
        <li key={entry} className={styles.legendEntry}>
          <span className={styles.swatch} data-entry={entry} />
          {names[entry]}
        </li>
      ))}
    </ul>
  );
}
