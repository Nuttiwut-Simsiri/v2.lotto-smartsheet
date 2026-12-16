// Server actions with Redis and the session mocked. `eval` is simulated in
// JavaScript with the same steps as SAVE_SCRIPT; the Lua script itself is not
// executed here.
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const db = new Map<string, string>();
  const read = (key: string) => {
    const v = db.get(key);
    if (v === undefined) return null;
    try { return JSON.parse(v); } catch { return v; } // the SDK parses JSON values
  };
  return {
    db,
    session: { user: { email: "u@example.com" } } as unknown,
    redis: {
      get: vi.fn(async (key: string) => read(key)),
      mget: vi.fn(async (...keys: string[]) => keys.map(read)),
      eval: vi.fn(async (_script: string, keys: string[], args: string[]) => {
        const [doc, rev, legacy, backup] = keys;
        const stored = Number(db.get(rev) ?? "0");
        if (stored !== Number(args[0])) return [0, stored];
        if (stored === 0 && db.has(legacy) && !db.has(backup)) db.set(backup, db.get(legacy)!);
        db.set(doc, args[1]);
        db.set(legacy, args[2]);
        db.set(rev, String(stored + 1));
        return [1, stored + 1];
      }),
    },
  };
});
vi.mock("@upstash/redis", () => ({ Redis: { fromEnv: () => mocks.redis } }));
vi.mock("@/auth", () => ({ auth: async () => mocks.session }));

import { loadWorkspace, saveWorkspace } from "./cloudActions";
import { newRound, type Workspace } from "@/domain/workspace";

const K = {
  doc: "lotto:workspace:u@example.com",
  rev: "lotto:workspace-rev:u@example.com",
  legacy: "user_orders:u@example.com",
  backup: "user_orders_backup_v1:u@example.com",
};
const legacyOrders = [{ id: "a", tm: 1, name: "A", number: "12", top: 10, tod: 0, bot: 0, sum: 10, color: "c" }];
const workspace = (orders = legacyOrders): Workspace => ({ schema: 2, current: { ...newRound("r", 1), orders }, history: [] });

beforeEach(() => {
  mocks.db.clear();
  mocks.session = { user: { email: "u@example.com" } };
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("loadWorkspace", () => {
  it("reads the old order list when no workspace exists yet", async () => {
    mocks.db.set(K.legacy, JSON.stringify(legacyOrders));
    const result = await loadWorkspace();
    expect(result).toMatchObject({ ok: true, rev: 0 });
    if (result.ok) expect(result.workspace.current.orders.map((o) => o.number)).toEqual(["12"]);
  });

  it("returns an empty workspace for a new account", async () => {
    const result = await loadWorkspace();
    expect(result.ok && result.workspace.current.orders).toEqual([]);
  });

  it("reports an error, and changes nothing, when the stored workspace is unreadable", async () => {
    mocks.db.set(K.doc, JSON.stringify({ schema: 2, current: "broken" }));
    expect(await loadWorkspace()).toEqual({ ok: false, error: "server" });
    expect(mocks.db.get(K.doc)).toBe(JSON.stringify({ schema: 2, current: "broken" }));
  });

  it("requires a signed-in user", async () => {
    mocks.session = null;
    expect(await loadWorkspace()).toEqual({ ok: false, error: "auth" });
  });
});

describe("saveWorkspace", () => {
  it("backs up the old list once, saves, and keeps the old key current for rollback", async () => {
    mocks.db.set(K.legacy, JSON.stringify(legacyOrders));
    const updated = workspace([...legacyOrders, { ...legacyOrders[0], id: "b", number: "34" }]);

    expect(await saveWorkspace(updated, 0)).toEqual({ ok: true, rev: 1 });
    expect(JSON.parse(mocks.db.get(K.backup)!)).toEqual(legacyOrders);
    expect(JSON.parse(mocks.db.get(K.legacy)!).map((o: { number: string }) => o.number)).toEqual(["12", "34"]);

    expect(await saveWorkspace(workspace([]), 1)).toEqual({ ok: true, rev: 2 });
    expect(JSON.parse(mocks.db.get(K.backup)!)).toEqual(legacyOrders); // never overwritten

    const loaded = await loadWorkspace();
    expect(loaded).toMatchObject({ ok: true, rev: 2 });
  });

  it("refuses a save based on an old revision", async () => {
    await saveWorkspace(workspace(), 0);
    expect(await saveWorkspace(workspace([]), 0)).toEqual({ ok: false, error: "conflict", rev: 1 });
    expect(JSON.parse(mocks.db.get(K.doc)!).current.orders).toHaveLength(1);
  });

  it("refuses data that is not a workspace, a bad revision, or a too-large payload", async () => {
    expect(await saveWorkspace(legacyOrders as never, 0)).toEqual({ ok: false, error: "invalid" });
    expect(await saveWorkspace(workspace(), -1)).toEqual({ ok: false, error: "invalid" });
    const huge = workspace(Array.from({ length: 20_000 }, (_, i) => ({ ...legacyOrders[0], id: `o${i}`, name: "ชื่อลูกค้ายาวมาก" })));
    expect(await saveWorkspace(huge, 0)).toEqual({ ok: false, error: "too_large" });
    expect(mocks.db.size).toBe(0);
  });

  it("requires a signed-in user", async () => {
    mocks.session = null;
    expect(await saveWorkspace(workspace(), 0)).toEqual({ ok: false, error: "auth" });
  });
});
