import { useCallback } from "react";

import { usePreferencesSlot } from "./preferencesRequest";

interface PreferencesSlotProps {
  className?: string | undefined;
  hidden?: boolean | undefined;
}

/**
 * The place of the page of the preferences in the window. It exists before
 * the page opens, so the page is drawn here from its first render.
 */
export function PreferencesSlot({ className, hidden }: PreferencesSlotProps) {
  const ref = useCallback((element: HTMLDivElement | null) => {
    if (!element) return undefined;
    usePreferencesSlot.setState({ slot: element });
    return () => {
      if (usePreferencesSlot.getState().slot === element)
        usePreferencesSlot.setState({ slot: null });
    };
  }, []);
  return <div ref={ref} className={className} hidden={hidden} />;
}
