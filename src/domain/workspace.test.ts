import { describe, expect, it } from "vitest";
import {
  isWorkspace,
  MAX_HISTORY,
  mergeWorkspace,
  setPaidInHistory,
  newRound,
  reopenRound,
  startNewRound,
  workspaceFromLegacy,
  workspaceSignature,
  type Round,
  type Workspace,
} from "./workspace";
import { normalizeOrders } from "./orders";
import { createRandom, type Random } from "@/test/random";
import type { Order } from "@/types/order";

const order = (o: Partial<Order>): Order => ({
  id: "id", tm: 1, name: "A", number: "12", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o,
});
const round = (id: string, r: Partial<Round> = {}): Round => ({ ...newRound(id, 1), ...r });
const ws = (current: Round, history: Round[] = []): Workspace => ({ schema: 2, current, history });
const numbers = (w: Workspace) => w.current.orders.map((o) => `${o.name}${o.number}:${o.top}`);

describe("rounds", () => {
  it("startNewRound archives the current round, resets results, keeps half-pay, caps history", () => {
    let w = ws(round("r0", {
      orders: [order({ top: 5 })], paidCustomers: ["A"],
      results: { top2digit: "12", bot2digit: "", top3digit: "", bot3digit1: "", bot3digit2: "" },
      halfPay: { threeDigit: "123", twoDigit: "45" },
    }));
    w = startNewRound(w, "r1", 100);
    expect(w.current).toEqual({ ...newRound("r1", 100), halfPay: { threeDigit: "123", twoDigit: "45" } });
    expect(w.history[0]).toMatchObject({ id: "r0", closedAt: 100, paidCustomers: ["A"] });
    for (let i = 2; i < 10; i++) w = startNewRound(w, `r${i}`, 100 + i);
    expect(w.history.map((r) => r.id)).toEqual(["r8", "r7", "r6", "r5"]);
    expect(w.history).toHaveLength(MAX_HISTORY);
  });

  it("reopenRound refuses when the current round has orders or the id is unknown", () => {
    const w = startNewRound(ws(round("r0", { orders: [order({})] })), "r1", 9);
    expect(reopenRound(w, "nope")).toBeNull();
    expect(reopenRound({ ...w, current: { ...w.current, orders: [order({})] } }, "r0")).toBeNull();
    expect(reopenRound(w, "r0")).toEqual(ws(round("r0", { orders: [order({})] })));
  });

  it("workspaceFromLegacy cleans the old order list", () => {
    const w = workspaceFromLegacy([order({ name: "", top: NaN, bot: 3 })], "r", 5);
    expect(w.current.orders[0]).toMatchObject({ name: "ไม่ระบุชื่อ", top: 0, bot: 3 });
    expect(isWorkspace(w)).toBe(true);
  });
});

describe("isWorkspace", () => {
  const valid = startNewRound(ws(round("r0", { orders: [order({})] })), "r1", 2);

  it("accepts a valid workspace", () => {
    expect(isWorkspace(valid)).toBe(true);
    expect(isWorkspace(JSON.parse(JSON.stringify(valid)))).toBe(true);
  });

  it.each([
    ["null", null],
    ["an old order list", [order({})]],
    ["a wrong schema", { ...valid, schema: 1 }],
    ["an order without id", { ...valid, current: { ...valid.current, orders: [{ ...order({}), id: 5 }] } }],
    ["a text amount", { ...valid, current: { ...valid.current, orders: [{ ...order({}), top: "5" }] } }],
    ["missing results", { ...valid, current: { ...valid.current, results: undefined } }],
    ["too much history", { ...valid, history: Array(MAX_HISTORY + 1).fill(valid.history[0]) }],
  ])("refuses %s", (_label, value) => {
    expect(isWorkspace(value)).toBe(false);
  });
});

describe("mergeWorkspace", () => {
  const base = ws(round("r0", {
    orders: normalizeOrders([order({ id: "a", name: "A", number: "12", top: 10 }), order({ id: "b", tm: 2, name: "B", number: "34", top: 5 })]),
    paidCustomers: ["A"],
  }));
  const withOrders = (w: Workspace, orders: Order[]): Workspace => ({ ...w, current: { ...w.current, orders: normalizeOrders(orders) } });

  it("keeps orders added on both sides", () => {
    const local = withOrders(base, [...base.current.orders, order({ id: "l", tm: 3, name: "C", number: "56", top: 1 })]);
    const remote = withOrders(base, [...base.current.orders, order({ id: "r", tm: 4, name: "D", number: "78", top: 2 })]);
    expect(numbers(mergeWorkspace(base, local, remote))).toEqual(["A12:10", "B34:5", "D78:2", "C56:1"]); // cloud's new customers first
  });

  it("adds up the same number bought for the same customer on both devices", () => {
    const local = withOrders(base, [...base.current.orders, order({ id: "l", tm: 3, name: "C", number: "56", top: 1 })]);
    const remote = withOrders(base, [...base.current.orders, order({ id: "r", tm: 4, name: "C", number: "56", top: 2 })]);
    expect(numbers(mergeWorkspace(base, local, remote))).toEqual(["A12:10", "B34:5", "C56:3"]);
  });

  it("applies deletions from either side", () => {
    const [a, b] = base.current.orders;
    expect(numbers(mergeWorkspace(base, withOrders(base, [b]), base))).toEqual(["B34:5"]);
    expect(numbers(mergeWorkspace(base, base, withOrders(base, [a])))).toEqual(["A12:10"]);
  });

  it("when both sides top up the same row, both top-ups count", () => {
    const [a, b] = base.current.orders;
    const merged = mergeWorkspace(base, withOrders(base, [{ ...a, top: 15 }, b]), withOrders(base, [{ ...a, top: 12, bot: 4 }, b]));
    expect(merged.current.orders[0]).toMatchObject({ number: "12", top: 17, bot: 4 });
  });

  it("deleted on one side and topped up on the other: only the top-up is kept", () => {
    const [a, b] = base.current.orders;
    expect(numbers(mergeWorkspace(base, withOrders(base, [b]), withOrders(base, [{ ...a, top: 13 }, b])))).toEqual(["A12:3", "B34:5"]);
  });

  it("a rename on one side and a deletion on the other removes the row", () => {
    const [a, b] = base.current.orders;
    expect(numbers(mergeWorkspace(base, withOrders(base, [b]), withOrders(base, [{ ...a, name: "Z" }, b])))).toEqual(["B34:5"]);
  });

  it("merges paid marks, results and half-pay field by field", () => {
    const local = ws({ ...base.current, paidCustomers: ["A", "B"], results: { ...base.current.results, top2digit: "12" } });
    const remote = ws({ ...base.current, paidCustomers: [], halfPay: { threeDigit: "", twoDigit: "45" }, results: { ...base.current.results, bot2digit: "34" } });
    const merged = mergeWorkspace(base, local, remote).current;
    expect(merged.paidCustomers).toEqual(["B"]); // A un-marked there, B marked here
    expect(merged.results).toMatchObject({ top2digit: "12", bot2digit: "34" });
    expect(merged.halfPay.twoDigit).toBe("45");
  });

  it("keeps รางวัลที่ 1 entered on another device when this device's round has none yet (Milestone 6)", () => {
    // base and this device were saved before the field existed: no firstPrize key at all, or an empty one
    const remote = ws({ ...base.current, results: { ...base.current.results, firstPrize: "000101", top3digit: "101", top2digit: "01" } });
    for (const local of [base, ws({ ...base.current, results: { ...base.current.results, firstPrize: "" } })]) {
      expect(mergeWorkspace(base, local, remote).current.results).toMatchObject({ firstPrize: "000101", top3digit: "101", top2digit: "01" });
    }
  });

  it("a รางวัลที่ 1 changed on this device wins, like the other result fields", () => {
    const local = ws({ ...base.current, results: { ...base.current.results, firstPrize: "272375", top3digit: "375", top2digit: "75" } });
    expect(mergeWorkspace(base, local, base).current.results).toMatchObject({ firstPrize: "272375", top3digit: "375", top2digit: "75" });
  });

  it("accepts a round with or without รางวัลที่ 1, but not one with a wrong type", () => {
    const results = base.current.results;
    expect(isWorkspace(ws({ ...base.current, results: { ...results, firstPrize: "000101" } }))).toBe(true);
    expect(isWorkspace(ws({ ...base.current, results }))).toBe(true);
    expect(isWorkspace(ws({ ...base.current, results: { ...results, firstPrize: 101 as unknown as string } }))).toBe(false);
  });

  it("when both sides started a new round, they become one round", () => {
    const local = startNewRound(base, "mine", 10);
    const remote = startNewRound(base, "theirs", 20);
    const l2 = withOrders(local, [order({ id: "x", name: "X", number: "11", top: 1 })]);
    const r2 = withOrders(remote, [order({ id: "y", name: "Y", number: "22", top: 2 })]);
    const merged = mergeWorkspace(base, l2, r2);
    expect(merged.current.id).toBe("theirs");
    expect(numbers(merged)).toEqual(["Y22:2", "X11:1"]);
    expect(merged.history.map((r) => r.id)).toEqual(["r0"]);
  });

  it("first sync (no base): the cloud's orders win when it has any; device values fill the gaps", () => {
    const local = ws(round("dev", {
      orders: [order({ id: "d", name: "Dev" })], paidCustomers: ["A"],
      results: { top2digit: "99", bot2digit: "", top3digit: "", bot3digit1: "", bot3digit2: "" },
    }));
    const remote = ws(round("cloud", { orders: [order({ id: "c", name: "A" })], results: { top2digit: "", bot2digit: "11", top3digit: "", bot3digit1: "", bot3digit2: "" } }));
    const merged = mergeWorkspace(null, local, remote);
    expect(merged.current).toMatchObject({ id: "cloud", paidCustomers: ["A"], results: { top2digit: "99", bot2digit: "11" } });
    expect(merged.current.orders.map((o) => o.name)).toEqual(["A"]);
    expect(mergeWorkspace(null, local, ws(round("cloud"))).current.orders.map((o) => o.name)).toEqual(["Dev"]);
  });
});

// ---------------------------------------------------------------------------
// Random checks of the merge rules
// ---------------------------------------------------------------------------

function randomOrders(r: Random, prefix: string, n: number): Order[] {
  return Array.from({ length: n }, (_, k) => order({
    id: `${prefix}${k}`, tm: r.int(0, 50), name: r.pick(["A", "B", "C"]),
    number: r.pick(["12", "34", "567", "890"]), top: r.pick([0, 5, 10]), bot: r.pick([0, 1]),
  }));
}
const money = (orders: Order[]) => orders.reduce((acc, o) => acc + o.top + o.tod + o.bot, 0);

describe("merge properties (2,000 random cases each)", () => {
  it("with no change on one side, the result is the other side", () => {
    const r = createRandom(7);
    for (let i = 0; i < 2000; i++) {
      const base = ws(round("r", { orders: normalizeOrders(randomOrders(r, "b", r.int(0, 8))) }));
      const changed = ws(round("r", { orders: normalizeOrders([...base.current.orders.filter(() => r.chance(0.7)), ...randomOrders(r, "n", r.int(0, 4))]) }));
      expect(workspaceSignature(mergeWorkspace(base, base, changed))).toBe(workspaceSignature(changed));
      expect(workspaceSignature(mergeWorkspace(base, changed, base))).toBe(workspaceSignature(changed));
    }
  });

  it("orders added on both sides are all kept: no baht is lost", () => {
    const r = createRandom(8);
    for (let i = 0; i < 2000; i++) {
      const base = ws(round("r", { orders: normalizeOrders(randomOrders(r, "b", r.int(0, 8))) }));
      const addedHere = randomOrders(r, "l", r.int(0, 4));
      const addedThere = randomOrders(r, "t", r.int(0, 4));
      const local = ws(round("r", { orders: normalizeOrders([...base.current.orders, ...addedHere]) }));
      const remote = ws(round("r", { orders: normalizeOrders([...base.current.orders, ...addedThere]) }));
      const merged = mergeWorkspace(base, local, remote);
      expect(money(merged.current.orders)).toBe(money(base.current.orders) + money(addedHere) + money(addedThere));
    }
  });
});

describe("setPaidInHistory (paying an old round later, 2026-12-17)", () => {
  const a = order({ id: "1", name: "A", number: "12", top: 10 });
  const b = order({ id: "2", name: "B", number: "34", top: 5 });
  const old = round("old", { closedAt: 5, orders: [a, b], paidCustomers: ["B"] });
  const older = round("older", { closedAt: 3, orders: [b] });

  it("marks the customer paid only in the rounds given", () => {
    const next = setPaidInHistory([old, older], ["old"], "A", true);
    expect(next[0].paidCustomers.sort()).toEqual(["A", "B"]);
    expect(next[1]).toBe(older);
  });

  it("can mark it unpaid again", () => {
    const next = setPaidInHistory([old], ["old"], "B", false);
    expect(next[0].paidCustomers).toEqual([]);
  });

  it("leaves rounds alone when nothing changes or the customer did not buy", () => {
    const next = setPaidInHistory([old, older], ["old", "older"], "B", true);
    expect(next[0]).toBe(old);
    expect(next[1].paidCustomers).toEqual(["B"]);
    expect(setPaidInHistory([older], ["older"], "A", true)[0]).toBe(older);
  });

  it("does not touch orders or the current round", () => {
    const next = setPaidInHistory([old], ["old"], "A", true);
    expect(next[0].orders).toBe(old.orders);
  });

  it("a paid mark set on one device survives a merge with another device's change", () => {
    const base = ws(round("cur"), [old]);
    const local = ws(round("cur"), setPaidInHistory([old], ["old"], "A", true));
    const remote = ws(round("cur", { orders: [order({ id: "9", name: "C", number: "99", top: 1 })] }), [old]);
    const merged = mergeWorkspace(base, local, remote);
    expect(merged.history[0].paidCustomers.sort()).toEqual(["A", "B"]);
    expect(merged.current.orders.map((o) => o.name)).toEqual(["C"]);
  });
});
