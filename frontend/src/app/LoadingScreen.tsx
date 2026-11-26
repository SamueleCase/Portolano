import { useEffect, useState } from "react";

import { LogoMark, MARK_ROUTE } from "../components/Logo";
import { ProgressCounter } from "../design/motion/ProgressCounter";
import { TracedPath } from "../design/motion/TracedPath";
import { LOADING_DELAY_MS } from "../design/tokens";
import { texts } from "../i18n/it";
import styles from "./LoadingScreen.module.css";

interface LoadingScreenProps {
  /** How far the loading is, 0–100: the real steps it has done (DEC-051.7). */
  value: number;
  /** The file being opened, once known. */
  fileName: string | null;
}

/** Whether `delayMs` has passed since the component mounted. */
function useElapsed(delayMs: number): boolean {
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setElapsed(true);
    }, delayMs);
    return () => {
      clearTimeout(timer);
    };
  }, [delayMs]);
  return elapsed;
}

/**
 * The loading («2a Caricamento»): the name at the top left, the mark large
 * on the right with the trace of its P and the accent going along it, the
 * file and the counter at the bottom left, over the constellation. It shows
 * nothing until the loading has lasted `LOADING_DELAY_MS`; then counter and
 * P follow `value`, gliding, or jumping with «Fermo». The status is named
 * as before the restyle; the moving parts are hidden from assistive
 * technologies, which would otherwise read every figure of the count.
 */
export function LoadingScreen({ value, fileName }: LoadingScreenProps) {
  const shown = useElapsed(LOADING_DELAY_MS);
  if (!shown) return null;
  return (
    <div className={styles.screen} role="status" aria-busy="true" aria-label={texts.app.loading}>
      <span className={styles.brand} aria-hidden="true">
        {texts.components.logo.wordmark}
      </span>
      <LogoMark
        className={styles.mark}
        aria-hidden="true"
        route={
          <>
            <path d={MARK_ROUTE} className={styles.trace} />
            <TracedPath d={MARK_ROUTE} value={value} className={styles.traced} />
          </>
        }
      />
      <div className={styles.progress}>
        <span className={styles.file}>{fileName}</span>
        <ProgressCounter value={value} className={styles.counter} aria-hidden="true" />
      </div>
    </div>
  );
}
