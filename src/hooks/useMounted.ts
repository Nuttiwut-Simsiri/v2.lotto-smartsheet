import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * False while rendering on the server and during hydration, true afterwards.
 * Use it to hold back content that depends on data saved in this browser
 * (for example an "empty" message), so it does not flash before the data is
 * read. Store values themselves can be read directly with the Zustand hooks:
 * they render the initial state during hydration and then update.
 */
export function useMounted(): boolean {
    return useSyncExternalStore(noop, () => true, () => false);
}
