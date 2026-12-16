import { create } from "zustand"
import { persist } from "zustand/middleware"
import { nanoid } from "nanoid"
import type { Round, Workspace } from "@/domain/workspace"

export type SyncStatus = "idle" | "saving" | "error"

interface RoundState {
    /** Id of the current round (งวด). */
    roundId: string
    startedAt: number
    /** Closed rounds, newest first. */
    history: Round[]
    /** The workspace as last saved to or loaded from the cloud (for merging). */
    base: Workspace | null
    /** Cloud revision of `base`. */
    rev: number
    syncStatus: SyncStatus
}

export const useRoundStore = create<RoundState>()(
    persist(
        (): RoundState => ({
            roundId: nanoid(),
            startedAt: Date.now(),
            history: [],
            base: null,
            rev: 0,
            syncStatus: "idle",
        }),
        {
            name: "rounds",
            version: 1,
            partialize: ({ syncStatus: _syncStatus, ...rest }) => rest,
        }
    )
)
