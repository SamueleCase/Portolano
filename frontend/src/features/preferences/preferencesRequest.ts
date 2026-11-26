import { create } from "zustand";

import { type OpenRequest, useRequests } from "../../state/requests";

/**
 * Where the page of the preferences goes (DEC-051.12): the window puts the
 * place of its index and work area here (`PreferencesSlot`), and the page,
 * mounted at its hook point like every function, is drawn into it. Without
 * a place (the gallery) the page stays where it is mounted.
 */
export const usePreferencesSlot = create<{ slot: HTMLElement | null }>(() => ({ slot: null }));

/** The open request of the preferences, if any: while it lasts they are the page of the window. */
export function usePreferencesRequest(): OpenRequest | undefined {
  return useRequests((state) => state.stack.find((open) => open.request.kind === "preferences"));
}
