import { create } from "zustand"
import { persist } from "zustand/middleware"
import { nanoid } from "nanoid"
import { setPaidInHistory, type Round, type Workspace } from "@/domain/workspace"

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
}

export const useRoundStore = create<RoundState>()(
    persist(
        (): RoundState => ({
            roundId: nanoid(),
            startedAt: Date.now(),
            history: [],
            base: null,
            rev: 0,
        }),
        {
            name: "rounds",
            version: 1,
        }
    )
)

/**
 * Marks a customer paid (or not) in closed rounds, for an old round paid later
 * (owner's request 2026-12-17). Saved to the cloud like any other change:
 * src/sync/cloudSync.ts saves when `history` changes.
 */
export function setPastRoundsPaid(name: string, roundIds: readonly string[], paid: boolean) {
    const { history } = useRoundStore.getState()
    const next = setPaidInHistory(history, roundIds, name, paid)
    if (next.some((round, i) => round !== history[i])) useRoundStore.setState({ history: next })
}
