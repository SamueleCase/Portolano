import { Search } from "lucide-react";
import { useEffect, useRef } from "react";

import { classNames } from "../../components/classNames";
import iconStyles from "../../components/icons/Icon.module.css";
import { iconSizeClass } from "../../components/icons/iconSizes";
import { TextField } from "../../components/TextField";
import { texts } from "../../i18n/it";
import { useWorkspace } from "../../state/workspace";
import styles from "./SearchField.module.css";

/**
 * The search of the document in the bar of the window (handoff, «2a
 * Finestra principale», DEC-051.10): it writes the query of the workspace,
 * which the index searches once the typing pauses; ⌘F and "Cerca" of the menu
 * bring the focus here.
 */
export function SearchField() {
  const t = texts.tree;
  const query = useWorkspace((state) => state.query);
  const setQuery = useWorkspace((state) => state.setQuery);
  const searchRequests = useWorkspace((state) => state.searchRequests);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchRequests > 0) field.current?.focus();
  }, [searchRequests]);

  return (
    <div className={styles.search}>
      <Search aria-hidden="true" className={classNames(iconStyles.icon, iconSizeClass.list)} />
      <TextField
        ref={field}
        type="search"
        variant="search"
        label={t.search}
        placeholder={t.searchPlaceholder}
        aria-keyshortcuts="Meta+F"
        className={styles.field}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
    </div>
  );
}
