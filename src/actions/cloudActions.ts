"use server"

// Cloud storage for one signed-in user (Upstash Redis).
//
// Keys (the email comes from the server-side session, never from the client):
//   lotto:workspace:<email>      the Workspace JSON (current round + history)
//   lotto:workspace-rev:<email>  revision number, +1 on every save
//   user_orders:<email>          the previous format (a bare Order[]). Read when
//                                no workspace exists yet, and still written on
//                                every save with the current round's orders, so
//                                the previous app version keeps working if the
//                                deployment is rolled back.
//   user_orders_backup_v1:<email> copy of user_orders as it was before the first
//                                workspace save (written once, never changed)
import { Redis } from "@upstash/redis"
import { nanoid } from "nanoid"
import { auth } from "@/auth"
import { isWorkspace, workspaceFromLegacy, type Workspace } from "@/domain/workspace"
import type { Order } from "@/types/order"

const redis = Redis.fromEnv()

/** Larger saves are refused (Upstash request limit is 1 MB on the free plan). */
const MAX_BYTES = 900_000

/**
 * Compare-and-set: saves only if the stored revision still equals ARGV[1].
 * KEYS: 1 workspace, 2 revision, 3 legacy orders, 4 legacy backup.
 * ARGV: 1 expected revision, 2 workspace JSON, 3 current orders JSON.
 * Returns {1, newRevision} or {0, storedRevision}.
 */
const SAVE_SCRIPT = `
local rev = tonumber(redis.call('GET', KEYS[2]) or '0') or 0
if rev ~= tonumber(ARGV[1]) then return {0, rev} end
if rev == 0 then
  local old = redis.call('GET', KEYS[3])
  if old then redis.call('SET', KEYS[4], old, 'NX') end
end
redis.call('SET', KEYS[1], ARGV[2])
redis.call('SET', KEYS[3], ARGV[3])
redis.call('SET', KEYS[2], tostring(rev + 1))
return {1, rev + 1}
`

async function userKeys() {
    const session = await auth()
    const email = session?.user?.email
    if (!email) return null
    return {
        workspace: `lotto:workspace:${email}`,
        rev: `lotto:workspace-rev:${email}`,
        legacy: `user_orders:${email}`,
        legacyBackup: `user_orders_backup_v1:${email}`,
    }
}

/** The SDK may return stored JSON already parsed. */
const parse = (value: unknown): unknown => (typeof value === "string" ? JSON.parse(value) : value)

export type LoadResult =
    | { ok: true; workspace: Workspace; rev: number }
    | { ok: false; error: "auth" | "server" }

export async function loadWorkspace(): Promise<LoadResult> {
    const keys = await userKeys()
    if (!keys) return { ok: false, error: "auth" }
    try {
        const [stored, rev] = await redis.mget<[unknown, unknown]>(keys.workspace, keys.rev)
        if (stored !== null && stored !== undefined) {
            const workspace = parse(stored)
            // Never replace data we cannot read; report it instead.
            if (!isWorkspace(workspace)) {
                console.error("Workspace in the cloud has an unexpected shape")
                return { ok: false, error: "server" }
            }
            return { ok: true, workspace, rev: Number(rev) || 0 }
        }
        const legacy = parse(await redis.get(keys.legacy))
        const orders = Array.isArray(legacy) ? (legacy as Order[]) : []
        return { ok: true, workspace: workspaceFromLegacy(orders, nanoid(), Date.now()), rev: Number(rev) || 0 }
    } catch (error) {
        console.error("Cloud load failed:", error)
        return { ok: false, error: "server" }
    }
}

export type SaveResult =
    | { ok: true; rev: number }
    | { ok: false; error: "auth" | "invalid" | "too_large" | "conflict" | "server"; rev?: number }

export async function saveWorkspace(workspace: Workspace, expectedRev: number): Promise<SaveResult> {
    const keys = await userKeys()
    if (!keys) return { ok: false, error: "auth" }
    if (!isWorkspace(workspace) || !Number.isInteger(expectedRev) || expectedRev < 0) {
        return { ok: false, error: "invalid" }
    }
    const json = JSON.stringify(workspace)
    if (new TextEncoder().encode(json).length > MAX_BYTES) return { ok: false, error: "too_large" }
    try {
        const [saved, rev] = await redis.eval<string[], [number, number]>(
            SAVE_SCRIPT,
            [keys.workspace, keys.rev, keys.legacy, keys.legacyBackup],
            [String(expectedRev), json, JSON.stringify(workspace.current.orders)],
        )
        return saved === 1 ? { ok: true, rev: Number(rev) } : { ok: false, error: "conflict", rev: Number(rev) }
    } catch (error) {
        console.error("Cloud save failed:", error)
        return { ok: false, error: "server" }
    }
}
