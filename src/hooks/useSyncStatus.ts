import { create } from "zustand"

export type SyncStatus = "idle" | "saving" | "error"

/**
 * Cloud sync state for this page session, set by src/sync/cloudSync.ts.
 * Kept out of the persisted stores (Milestone 7): there, every status change
 * rewrote all orders and the round history to browser storage, twice per save.
 */
export const useSyncStatus = create<{ status: SyncStatus }>(() => ({ status: "idle" }))
