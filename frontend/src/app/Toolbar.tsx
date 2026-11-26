import { classNames } from "../components/classNames";
import { Logo } from "../components/Logo";
import { entrance } from "../design/motion/sequence";
import { AddMenu } from "../features/tree/AddMenu";
import { SearchField } from "../features/tree/SearchField";
import { texts } from "../i18n/it";
import { Breadcrumbs } from "./Breadcrumbs";
import styles from "./Toolbar.module.css";

/**
 * The bar of the window (handoff, «2a Finestra principale», DEC-051.10): a
 * pill whose left end leaves room for the native traffic lights (no fake
 * ones, §8; DEC-050.1), then the logo, the path of the selection, the search
 * and the "+" of the new nodes and the import. "Connetti" lives in the
 * detail card. The bar drags the window (`data-tauri-drag-region`), its
 * controls excepted. It is the first to come in.
 */
export function Toolbar({ documentName }: { documentName: string }) {
  const motion = entrance(0);
  return (
    <header
      aria-label={texts.app.toolbar.label}
      className={classNames(styles.bar, motion.className)}
      style={motion.style}
      data-tauri-drag-region=""
    >
      <Logo />
      <Breadcrumbs documentName={documentName} />
      <SearchField />
      <AddMenu />
    </header>
  );
}
