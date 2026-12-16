import { useMounted } from "@/hooks/useMounted";

/**
 * Reads a persisted Zustand store in a component that is also rendered on the
 * server. Returns undefined during the server render and hydration (the server
 * cannot see browser storage, so rendering stored data there would not match),
 * then the store's current value.
 *
 * Replaces the old useClientStore(), which copied the value into state in an
 * effect and so showed it one store change late: the home order table waited
 * for the first cloud sync (about 4.7 s when the sync failed).
 */
/** A Zustand hook (any store created with create()). */
type StoreHook<S> = <U>(selector: (state: S) => U) => U;

export function useClientStore<S, T>(store: StoreHook<S>, selector: (state: S) => T): T | undefined {
    const value = store(selector);
    return useMounted() ? value : undefined;
}
