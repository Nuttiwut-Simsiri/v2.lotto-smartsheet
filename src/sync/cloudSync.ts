// Keeps this device's data and the cloud in step.
//
// What is synced: the current round (orders, paid marks, draw results,
// half-pay lists) and the round history. Before Milestone 2 only the order list
// was synced, and a save always overwrote the cloud.
//
// How:
// - Any change is saved 2 seconds after the last edit (same delay as before).
// - Each save carries the cloud revision it was based on. If another device
//   saved in between, the save is refused; this device then loads the cloud
//   copy, merges (src/domain/workspace.ts mergeWorkspace) and saves again.
// - Nothing is saved until a load has succeeded in this session, so a device
//   that failed to load cannot overwrite newer cloud data (risk D3).
// - Loads happen on start and whenever the app comes back to the foreground;
//   unsaved local changes are merged, not replaced (risk D2).
// - Unsaved changes stay in this browser's storage and are merged on the next
//   successful load, so closing the tab early loses nothing (risk D4).
import { nanoid } from "nanoid"
import { loadWorkspace, saveWorkspace } from "@/actions/cloudActions"
import { customersOf, normalizeOrders } from "@/domain/orders"
import {
    mergeWorkspace,
    reopenRound,
    startNewRound,
    WORKSPACE_SCHEMA,
    workspaceSignature,
    type Workspace,
} from "@/domain/workspace"
import { useMainStore } from "@/hooks/useMainStore"
import { useRewardnHPStore } from "@/hooks/useRewardStore"
import { useRoundStore, type SyncStatus } from "@/hooks/useRoundStore"

export const SAVE_DELAY = 2_000
const MAX_CONFLICT_RETRIES = 3

let timer: ReturnType<typeof setTimeout> | null = null
let loadedThisSession = false
let queue: Promise<void> = Promise.resolve()

/** Runs cloud tasks one at a time, in order. */
function enqueue(task: () => Promise<void>): Promise<void> {
    queue = queue.catch(() => undefined).then(task)
    return queue
}

function setStatus(status: SyncStatus) {
    useRoundStore.setState({ syncStatus: status })
    useMainStore.setState({
        isSyncing: status === "saving",
        ...(status === "idle" ? { lastSynced: Date.now() } : {}),
    })
}

/** This device's data as a Workspace. */
export function localWorkspace(): Workspace {
    const main = useMainStore.getState()
    const reward = useRewardnHPStore.getState()
    const round = useRoundStore.getState()
    return {
        schema: WORKSPACE_SCHEMA,
        current: {
            id: round.roundId,
            startedAt: round.startedAt,
            orders: main.orders,
            paidCustomers: main.paidCustomers,
            results: {
                firstPrize: reward.firstPrize ?? "",
                top2digit: reward.topTwoDigit ?? "",
                bot2digit: reward.botTwoDigit ?? "",
                top3digit: reward.topThreeDigit ?? "",
                bot3digit1: reward.botThreeDigit1 ?? "",
                bot3digit2: reward.botThreeDigit2 ?? "",
            },
            halfPay: {
                threeDigit: reward.HPNumbers?.threeDigit?.[1] ?? "",
                twoDigit: reward.HPNumbers?.twoDigit?.[1] ?? "",
            },
        },
        history: round.history,
    }
}

/** Puts a Workspace into the stores the screens read. */
export function applyWorkspace(ws: Workspace) {
    const orders = normalizeOrders(ws.current.orders)
    const customers = customersOf(orders)
    const main = useMainStore.getState()
    const keepFilter = main.filterKeyword === "ทั้งหมด" || customers.some((c) => c.name === main.filterKeyword)
    useMainStore.setState({
        orders,
        uniqOrder: customers,
        paidCustomers: ws.current.paidCustomers,
        filterKeyword: keepFilter ? main.filterKeyword : "ทั้งหมด",
    })
    useMainStore.getState().summarize()

    const hp = useRewardnHPStore.getState().HPNumbers
    useRewardnHPStore.setState({
        firstPrize: ws.current.results.firstPrize ?? "",
        topTwoDigit: ws.current.results.top2digit,
        botTwoDigit: ws.current.results.bot2digit,
        topThreeDigit: ws.current.results.top3digit,
        botThreeDigit1: ws.current.results.bot3digit1,
        botThreeDigit2: ws.current.results.bot3digit2,
        HPNumbers: {
            threeDigit: [hp?.threeDigit?.[0] ?? "3 บน เต็ง โต๊ด", ws.current.halfPay.threeDigit, "/"],
            twoDigit: [hp?.twoDigit?.[0] ?? "2 บน-ล่าง", ws.current.halfPay.twoDigit, "/"],
        },
    })

    useRoundStore.setState({ roundId: ws.current.id, startedAt: ws.current.startedAt, history: ws.history })
}

async function load(attempt = 0): Promise<void> {
    setStatus("saving")
    const result = await loadWorkspace()
    if (!result.ok) {
        setStatus("error")
        useMainStore.setState({ isloaded: true })
        return
    }
    const { base } = useRoundStore.getState()
    const local = localWorkspace()
    const unsaved = !base || workspaceSignature(local) !== workspaceSignature(base)
    applyWorkspace(unsaved ? mergeWorkspace(base, local, result.workspace) : result.workspace)
    useRoundStore.setState({ base: result.workspace, rev: result.rev })
    useMainStore.setState({ isloaded: true })
    loadedThisSession = true
    await save(attempt)
}

async function save(attempt = 0): Promise<void> {
    if (!loadedThisSession) return load(attempt)
    const { base, rev } = useRoundStore.getState()
    const local = localWorkspace()
    if (base && workspaceSignature(local) === workspaceSignature(base)) {
        setStatus("idle")
        return
    }
    setStatus("saving")
    const result = await saveWorkspace(local, rev)
    if (result.ok) {
        useRoundStore.setState({ base: local, rev: result.rev })
        setStatus("idle")
    } else if (result.error === "conflict" && attempt < MAX_CONFLICT_RETRIES) {
        await load(attempt + 1)
    } else {
        console.error("Cloud save failed:", result.error)
        setStatus("error")
    }
}

/** Saves after SAVE_DELAY without further changes. */
export function scheduleSave() {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
        timer = null
        void enqueue(() => save())
    }, SAVE_DELAY)
}

/** Saves now (pending delay skipped). */
export function saveNow(): Promise<void> {
    if (timer) clearTimeout(timer)
    timer = null
    return enqueue(() => save())
}

/** Loads from the cloud and merges any unsaved changes. */
export function loadNow(): Promise<void> {
    return enqueue(() => load())
}

/** Closes the current round (kept in history) and starts an empty one. */
export function beginNewRound(): Promise<void> {
    applyWorkspace(startNewRound(localWorkspace(), nanoid(), Date.now()))
    return saveNow()
}

/** Makes a closed round current again; only while the current round is empty. */
export function restoreRound(id: string): boolean {
    const ws = reopenRound(localWorkspace(), id)
    if (!ws) return false
    applyWorkspace(ws)
    void saveNow()
    return true
}

/** Starts syncing; returns a function that stops it. */
export function startCloudSync(): () => void {
    const unsubscribe = [
        useMainStore.subscribe((s, p) => {
            if (s.orders !== p.orders || s.paidCustomers !== p.paidCustomers) scheduleSave()
        }),
        useRewardnHPStore.subscribe((s, p) => {
            if (
                s.firstPrize !== p.firstPrize ||
                s.topTwoDigit !== p.topTwoDigit || s.botTwoDigit !== p.botTwoDigit ||
                s.topThreeDigit !== p.topThreeDigit || s.botThreeDigit1 !== p.botThreeDigit1 ||
                s.botThreeDigit2 !== p.botThreeDigit2 || s.HPNumbers !== p.HPNumbers
            ) scheduleSave()
        }),
        useRoundStore.subscribe((s, p) => {
            if (s.roundId !== p.roundId || s.history !== p.history) scheduleSave()
        }),
    ]

    const onVisibility = () => {
        if (document.visibilityState === "visible") void loadNow()
        else void saveNow()
    }
    const onPageHide = () => void saveNow()
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("pagehide", onPageHide)
    void loadNow()

    return () => {
        unsubscribe.forEach((u) => u())
        document.removeEventListener("visibilitychange", onVisibility)
        window.removeEventListener("pagehide", onPageHide)
        if (timer) clearTimeout(timer)
        timer = null
    }
}

/** For tests only. */
export function resetCloudSyncForTests() {
    if (timer) clearTimeout(timer)
    timer = null
    loadedThisSession = false
    queue = Promise.resolve()
}
