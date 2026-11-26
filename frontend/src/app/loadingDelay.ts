import { useEffect, useState } from "react";

import { LOADING_DELAY_MS } from "../design/tokens";

/**
 * Whether the loading screen shows (DEC-051.7): only once a loading has
 * lasted `LOADING_DELAY_MS`, so that a quick one shows nothing, and until it
 * ends, with no minimum duration. Each new loading waits again.
 */
export function useLoadingShown(loading: boolean): boolean {
  const [state, setState] = useState({ loading, elapsed: false });
  // A new loading, or its end, starts the count again (React's "adjusting
  // state when a prop changes").
  if (state.loading !== loading) setState({ loading, elapsed: false });

  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => {
      setState((current) => ({ ...current, elapsed: true }));
    }, LOADING_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [loading]);

  return loading && state.loading && state.elapsed;
}
