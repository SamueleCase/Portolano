import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { applyDensity } from "../design/appearance";
import { backgroundControl } from "../design/background/backgroundControl";
import { bindMotionLevel, motionLevel } from "../design/motion/motionLevel";
import { uiPreferencesQuery } from "../ipc/queries";

/**
 * Applies the preferences of the interface (`ui_prefs_get`): density to the
 * whole window, "Riduci movimento" to the level of motion, which also follows
 * the system setting (DEC-051.11), the animated background to its canvas
 * (SPEC-UI §5.2). They change at once when the preferences change.
 */
export function useAppearance(): void {
  const preferences = useQuery(uiPreferencesQuery).data;

  // The level is on the root from the start, before the preferences arrive.
  useEffect(() => bindMotionLevel(document.documentElement), []);

  useEffect(() => {
    if (!preferences) return;
    const { density, reduceMotion, background } = preferences;
    applyDensity(document.documentElement, density);
    motionLevel.setPreference(reduceMotion);
    backgroundControl.setMode(background);
  }, [preferences]);

  // The frame probe of DEC-051.8: `VITE_PORTOLANO_FPS=1 npm run tauri dev`.
  // Vite drops the branch, and the probe with it, from every other build.
  useEffect(() => {
    if (import.meta.env.DEV && import.meta.env.VITE_PORTOLANO_FPS === "1") {
      let stop: (() => void) | undefined;
      let cancelled = false;
      void import("../design/motion/frameProbe").then(({ startFrameProbe }) => {
        if (!cancelled) stop = startFrameProbe(document);
      });
      return () => {
        cancelled = true;
        stop?.();
      };
    }
    return undefined;
  }, []);
}
