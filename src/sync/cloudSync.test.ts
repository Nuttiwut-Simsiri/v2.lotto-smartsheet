// Tests for cloud sync and rounds. The cloud is an in-memory fake with the
// same compare-and-set rule as the server script in src/actions/cloudActions.ts
// (a save is refused unless it names the stored revision). The Redis script
// itself is not run here.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Workspace } from "@/domain/workspace";

const cloud = vi.hoisted(() => ({
  doc: null as unknown,
  rev: 0,
  legacy: [] as unknown[],
  failLoad: false,
  loadWorkspace: vi.fn(),
  saveWorkspace: vi.fn(),
}));
vi.mock("@/actions/cloudActions", () => ({
  loadWorkspace: cloud.loadWorkspace,
  saveWorkspace: cloud.saveWorkspace,
}));

import { MAX_HISTORY, startNewRound, workspaceFromLegacy } from "@/domain/workspace";
import { useMainStore } from "@/hooks/useMainStore";
import { useRewardnHPStore } from "@/hooks/useRewardStore";
import { useRoundStore } from "@/hooks/useRoundStore";
import { useSyncStatus } from "@/hooks/useSyncStatus";
import type { Order } from "@/types/order";
import {
  beginNewRound,
  loadNow,
  localWorkspace,
  resetCloudSyncForTests,
  restoreRound,
  saveNow,
  SAVE_DELAY,
  startCloudSync,
} from "./cloudSync";

const main = () => useMainStore.getState();
const stored = () => cloud.doc as Workspace;

function add(name: string, number: string, price: number, setType = "บน") {
  main().editNewOrder({ name, color: `c-${name}`, number: "" });
  main().editNewOrder({ setType, price, number });
  main().stageCurrentOrder();
  main().commitStagedOrders();
}

const order = (o: Partial<Order>): Order => ({
  id: "id", tm: 1, name: "A", number: "12", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o,
});

/** Another device saving directly to the cloud. */
function otherDeviceSaves(change: (ws: Workspace) => Workspace) {
  // An account with nothing saved yet holds what the last load returned.
  cloud.doc = change(structuredClone(stored() ?? useRoundStore.getState().base!));
  cloud.rev += 1;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
  localStorage.clear();
  resetCloudSyncForTests();
  useSyncStatus.setState({ status: "idle" });
  useMainStore.setState(useMainStore.getInitialState(), true);
  useRewardnHPStore.setState(useRewardnHPStore.getInitialState(), true);
  useRoundStore.setState({ ...useRoundStore.getInitialState(), roundId: "local-round", startedAt: 1 }, true);

  cloud.doc = null;
  cloud.rev = 0;
  cloud.legacy = [];
  cloud.failLoad = false;
  cloud.loadWorkspace.mockReset().mockImplementation(async () => {
    if (cloud.failLoad) return { ok: false, error: "server" };
    if (cloud.doc) return { ok: true, workspace: structuredClone(cloud.doc), rev: cloud.rev };
    return { ok: true, workspace: workspaceFromLegacy(structuredClone(cloud.legacy) as Order[], "cloud-round", 500), rev: cloud.rev };
  });
  cloud.saveWorkspace.mockReset().mockImplementation(async (ws: Workspace, rev: number) => {
    if (rev !== cloud.rev) return { ok: false, error: "conflict", rev: cloud.rev };
    cloud.doc = structuredClone(ws);
    cloud.rev += 1;
    return { ok: true, rev: cloud.rev };
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("first sync after the upgrade", () => {
  it("takes the orders from the old cloud list, keeps this device's paid marks, results and half-pay, and saves the new format", async () => {
    cloud.legacy = [
      order({ id: "a", name: "A", number: "12", top: 10 }),
      order({ id: "b", tm: 2, name: "B", number: "34", bot: 5 }),
    ];
    // what this browser had before the upgrade
    add("Old", "99", 1);
    useMainStore.setState({ paidCustomers: ["B"] });
    useRewardnHPStore.getState().setRewardDigit("34", "bot2digit");
    useRewardnHPStore.getState().setHPN("12", "2 บน-ล่าง");

    await loadNow();

    expect(main().orders.map((o) => o.number)).toEqual(["12", "34"]);
    expect(main().summaryOrders.find((s) => s.name === "B")?.isPaid).toBe(true);
    expect(main().currentAmount).toBe(5);
    expect(stored().current).toMatchObject({
      id: "cloud-round",
      paidCustomers: ["B"],
      results: { bot2digit: "34" },
      halfPay: { twoDigit: "12" },
    });
    expect(cloud.rev).toBe(1);
  });

  it("keeps this device's orders when the cloud has none", async () => {
    add("A", "12", 10);
    await loadNow();
    expect(stored().current.orders.map((o) => o.number)).toEqual(["12"]);
  });

  it("fixed (bug B4): stored orders without a name are counted under ไม่ระบุชื่อ", async () => {
    cloud.legacy = [order({ id: "x", name: "", top: 10 }), order({ id: "y", name: "A", number: "34", top: 7 })];
    await loadNow();
    expect(main().summaryOrders.map((s) => [s.name, s.sum])).toEqual([["ไม่ระบุชื่อ", 10], ["A", 7]]);
    expect(main().total).toBe(17);
  });
});

describe("saving", () => {
  it("saves 2 seconds after the last change, including paid marks (bug B8) and results", async () => {
    await loadNow();
    const stop = startCloudSyncForTest();
    await vi.advanceTimersByTimeAsync(0); // the load sync runs on start
    add("A", "12", 10);
    await vi.advanceTimersByTimeAsync(1_500);
    main().onPaidOrder(true, main().summaryOrders[0].id);
    useRewardnHPStore.getState().setRewardDigit("12", "top2digit");
    await vi.advanceTimersByTimeAsync(SAVE_DELAY - 1);
    expect(stored()?.current.orders ?? []).toEqual([]);

    await vi.advanceTimersByTimeAsync(1);
    expect(stored().current).toMatchObject({ paidCustomers: ["A"], results: { top2digit: "12" } });
    expect(stored().current.orders.map((o) => o.number)).toEqual(["12"]);
    expect(main().lastSynced).not.toBeNull();
    expect(useSyncStatus.getState().status).toBe("idle");
    stop();
  });

  it("saves รางวัลที่ 1 with 3 ตัวบน and 2 ตัวบน from its last digits, and loads it on another device (Milestone 6)", async () => {
    await loadNow();
    const stop = startCloudSyncForTest();
    await vi.advanceTimersByTimeAsync(0);
    useRewardnHPStore.getState().setFirstPrize("000");
    await vi.advanceTimersByTimeAsync(SAVE_DELAY);
    expect(stored().current.results).toMatchObject({ firstPrize: "000", top3digit: "", top2digit: "" });

    useRewardnHPStore.getState().setFirstPrize("000101");
    await vi.advanceTimersByTimeAsync(SAVE_DELAY);
    expect(stored().current.results).toMatchObject({ firstPrize: "000101", top3digit: "101", top2digit: "01" });
    stop();

    // another device (fresh stores) loads it
    resetCloudSyncForTests();
    useRewardnHPStore.setState(useRewardnHPStore.getInitialState(), true);
    useRoundStore.setState({ ...useRoundStore.getInitialState(), roundId: "local-round", startedAt: 1 }, true);
    await loadNow();
    expect(useRewardnHPStore.getState()).toMatchObject({ firstPrize: "000101", topThreeDigit: "101", topTwoDigit: "01" });
  });

  it("does not rewrite the round history in browser storage when only the sync status changes (Milestone 7)", async () => {
    const setItem = vi.spyOn(localStorage, "setItem");
    cloud.failLoad = true;
    await loadNow();
    expect(useSyncStatus.getState().status).toBe("error");
    expect(setItem.mock.calls.filter(([key]) => key === "rounds")).toEqual([]);
    setItem.mockRestore();
  });

  it("saves nothing until a load has succeeded (risk D3)", async () => {
    cloud.failLoad = true;
    add("A", "12", 10);
    await saveNow();
    expect(cloud.saveWorkspace).not.toHaveBeenCalled();
    expect(useSyncStatus.getState().status).toBe("error");

    cloud.failLoad = false;
    await saveNow();
    expect(stored().current.orders.map((o) => o.number)).toEqual(["12"]);
  });

  it("does not save when nothing changed", async () => {
    await loadNow();
    cloud.saveWorkspace.mockClear();
    main().summarize();
    await saveNow();
    expect(cloud.saveWorkspace).not.toHaveBeenCalled();
  });
});

describe("two devices", () => {
  it("merges instead of overwriting when another device saved first (risk D1)", async () => {
    add("A", "12", 10);
    await loadNow();
    otherDeviceSaves((ws) => ({
      ...ws,
      current: { ...ws.current, orders: [...ws.current.orders, order({ id: "other", tm: 5, name: "B", number: "34", top: 3, color: "cB" })] },
    }));

    add("C", "56", 1);
    await saveNow();

    expect(stored().current.orders.map((o) => `${o.name}${o.number}`)).toEqual(["A12", "B34", "C56"]);
    expect(main().orders.map((o) => `${o.name}${o.number}`)).toEqual(["A12", "B34", "C56"]);
    expect(main().total).toBe(14);
  });

  it("applies a deletion made on the other device and keeps one made here", async () => {
    add("A", "12", 10);
    add("B", "34", 5);
    add("C", "56", 1);
    await loadNow();
    otherDeviceSaves((ws) => ({ ...ws, current: { ...ws.current, orders: ws.current.orders.filter((o) => o.name !== "A") } }));

    main().removeOrder(main().orders.find((o) => o.name === "C")!.id);
    await saveNow();

    expect(stored().current.orders.map((o) => o.name)).toEqual(["B"]);
  });

  it("merges unsaved changes on load instead of replacing them (risk D2)", async () => {
    await loadNow();
    otherDeviceSaves((ws) => ({ ...ws, current: { ...ws.current, orders: [order({ id: "o", name: "B", number: "34", top: 3 })] } }));
    add("A", "12", 10); // not saved yet
    await loadNow();
    expect(main().orders.map((o) => o.name).sort()).toEqual(["A", "B"]);
    expect(stored().current.orders.map((o) => o.name).sort()).toEqual(["A", "B"]);
  });

  it("keeps changes made to a round that the other device closed, in history", async () => {
    add("A", "12", 10);
    await loadNow();
    otherDeviceSaves((ws) => startNewRound(ws, "new-round", 2_000_000));

    add("A", "34", 5); // made on this device, still in the old round
    await saveNow();

    expect(stored().current.id).toBe("new-round");
    expect(stored().current.orders).toEqual([]);
    expect(stored().history[0].orders.map((o) => o.number)).toEqual(["12", "34"]);
    expect(main().orders).toEqual([]);
  });
});

describe("rounds", () => {
  it("closing a round keeps it in history and starts an empty one; results reset, half-pay kept", async () => {
    await loadNow();
    add("A", "12", 10);
    main().onPaidOrder(true, main().summaryOrders[0].id);
    useRewardnHPStore.getState().setRewardDigit("12", "top2digit");
    useRewardnHPStore.getState().setHPN("45", "2 บน-ล่าง");

    await beginNewRound();

    expect(main().orders).toEqual([]);
    expect(main().total).toBe(0);
    expect(useRewardnHPStore.getState().topTwoDigit).toBe("");
    expect(useRewardnHPStore.getState().HPNumbers.twoDigit[1]).toBe("45");
    const [closed] = useRoundStore.getState().history;
    expect(closed).toMatchObject({ paidCustomers: ["A"], results: { top2digit: "12" }, closedAt: 1_000_000 });
    expect(closed.orders.map((o) => o.number)).toEqual(["12"]);
    expect(stored().history).toHaveLength(1);
  });

  it(`keeps only the newest ${MAX_HISTORY} closed rounds`, async () => {
    await loadNow();
    for (let i = 1; i <= MAX_HISTORY + 2; i++) {
      add("A", String(10 + i), i);
      vi.setSystemTime(1_000_000 + i);
      await beginNewRound();
    }
    const history = useRoundStore.getState().history;
    expect(history).toHaveLength(MAX_HISTORY);
    expect(history.map((r) => r.orders[0].number)).toEqual(["16", "15", "14", "13"]);
  });

  it("reopens a closed round only while the current round is empty", async () => {
    await loadNow();
    add("A", "12", 10);
    await beginNewRound();
    const closedId = useRoundStore.getState().history[0].id;

    add("B", "34", 5);
    expect(restoreRound(closedId)).toBe(false);

    main().removeOrder(main().orders[0].id);
    expect(restoreRound(closedId)).toBe(true);
    expect(main().orders.map((o) => o.number)).toEqual(["12"]);
    expect(useRoundStore.getState()).toMatchObject({ roundId: closedId, history: [] });
    expect(localWorkspace().current.closedAt).toBeUndefined();
  });
});

/** startCloudSync() needs `document` and `window`; give it minimal stand-ins. */
function startCloudSyncForTest() {
  const target = { addEventListener: () => {}, removeEventListener: () => {}, visibilityState: "visible" };
  vi.stubGlobal("document", target);
  vi.stubGlobal("window", target);
  const stop = startCloudSync();
  return () => {
    stop();
    vi.unstubAllGlobals();
  };
}
