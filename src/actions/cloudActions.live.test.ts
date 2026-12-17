// Live check of the cloud actions against the real Upstash database,
// including the Redis save script (the other tests use an in-memory stand-in).
//
// Runs only with:  npm run test:upstash
// (Vitest mode "upstash"; reads UPSTASH_REDIS_REST_URL and
// UPSTASH_REDIS_REST_TOKEN from .env.local). `npm test` always skips it, even
// where those variables are set.
//
// Only the sign-in is faked: the session email is a made-up test address, so
// every key this test touches belongs to that address and to no customer:
//   lotto:workspace:<test email>, lotto:workspace-rev:<test email>,
//   user_orders:<test email>, user_orders_backup_v1:<test email>
// All of them are deleted at the end, also when a check fails.
import { afterAll, describe, expect, it, vi } from "vitest";

const LIVE = (import.meta as unknown as { env: { MODE?: string } }).env.MODE === "upstash";
const EMAIL = vi.hoisted(() => `selftest-${Date.now()}-${Math.random().toString(36).slice(2)}@example.invalid`);

vi.mock("@/auth", () => ({ auth: async () => ({ user: { email: EMAIL } }) }));

const KEYS = {
  workspace: `lotto:workspace:${EMAIL}`,
  rev: `lotto:workspace-rev:${EMAIL}`,
  legacy: `user_orders:${EMAIL}`,
  backup: `user_orders_backup_v1:${EMAIL}`,
};

describe.skipIf(!LIVE)("cloud actions against real Upstash (test keys only)", async () => {
  const { Redis } = await import("@upstash/redis");
  const { loadWorkspace, saveWorkspace } = await import("./cloudActions");
  const { newRound } = await import("@/domain/workspace");
  const redis = Redis.fromEnv();

  const legacyOrders = [{ id: "a", tm: 1, name: "ทดสอบ", number: "12", top: 10, tod: 0, bot: 0, sum: 10, color: "c" }];
  const workspace = (orders: typeof legacyOrders) => ({ schema: 2 as const, current: { ...newRound("r", 1), orders }, history: [] });

  afterAll(async () => {
    await redis.del(...Object.values(KEYS));
    expect(await redis.exists(...Object.values(KEYS))).toBe(0);
  });

  it("starts with none of the test keys present", async () => {
    expect(await redis.exists(...Object.values(KEYS))).toBe(0);
  });

  it("reads the old order list when no workspace exists", async () => {
    await redis.set(KEYS.legacy, JSON.stringify(legacyOrders));
    const result = await loadWorkspace();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.rev).toBe(0);
    expect(result.workspace.current.orders.map((o) => o.number)).toEqual(["12"]);
  });

  it("first save: backs up the old list, stores the workspace, updates the old key, revision 1", async () => {
    const updated = workspace([...legacyOrders, { ...legacyOrders[0], id: "b", number: "345" }]);
    expect(await saveWorkspace(updated, 0)).toEqual({ ok: true, rev: 1 });
    expect(await redis.get(KEYS.backup)).toEqual(legacyOrders);
    expect((await redis.get<typeof legacyOrders>(KEYS.legacy))!.map((o) => o.number)).toEqual(["12", "345"]);
    expect(Number(await redis.get(KEYS.rev))).toBe(1);
  });

  it("refuses a save based on an old revision and changes nothing", async () => {
    const before = await redis.get(KEYS.workspace);
    expect(await saveWorkspace(workspace([]), 0)).toEqual({ ok: false, error: "conflict", rev: 1 });
    expect(await redis.get(KEYS.workspace)).toEqual(before);
    expect(Number(await redis.get(KEYS.rev))).toBe(1);
  });

  it("second save: revision 2, backup unchanged, and loading returns what was saved", async () => {
    expect(await saveWorkspace(workspace(legacyOrders), 1)).toEqual({ ok: true, rev: 2 });
    expect(await redis.get(KEYS.backup)).toEqual(legacyOrders);
    const loaded = await loadWorkspace();
    expect(loaded).toMatchObject({ ok: true, rev: 2 });
    if (loaded.ok) expect(loaded.workspace.current.orders).toEqual(legacyOrders);
  });

  it("keeps รางวัลที่ 1 and the results taken from it through a save and a load (Milestone 6)", async () => {
    const ws = workspace(legacyOrders);
    ws.current.results = { ...ws.current.results, firstPrize: "000101", top3digit: "101", top2digit: "01" };
    expect(await saveWorkspace(ws, 2)).toEqual({ ok: true, rev: 3 });
    const loaded = await loadWorkspace();
    expect(loaded).toMatchObject({ ok: true, rev: 3 });
    if (loaded.ok) expect(loaded.workspace.current.results).toEqual(ws.current.results);
  });

  it("an account with no old list gets no backup key", async () => {
    await redis.del(...Object.values(KEYS));
    expect(await saveWorkspace(workspace([]), 0)).toEqual({ ok: true, rev: 1 });
    expect(await redis.exists(KEYS.backup)).toBe(0);
  });
});
