import { describe, expect, it } from "vitest";
import { customerHistory, customersWithTotals, debtorsOf, matchesCustomer, pastDebts } from "./customers";
import { newRound, type Round } from "./workspace";
import type { Order } from "@/types/order";

const order = (o: Partial<Order>): Order => ({
  id: "id", tm: 1, name: "A", number: "12", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o,
});

describe("customersWithTotals", () => {
  const orders = [
    order({ id: "1", name: "สมชาย", color: "x", number: "123", top: 20, tod: 20 }),
    order({ id: "2", name: "สมชาย", color: "x", number: "45", top: 50, bot: 50 }),
    order({ id: "3", name: "มาลี", color: "y", number: "67", bot: 100 }),
  ];

  it("groups orders by name in list order, with totals, paid status and prize", () => {
    const list = customersWithTotals(orders, ["มาลี"], new Map([["สมชาย", 1100]]));
    expect(list.map((c) => [c.name, c.color, c.orders.map((o) => o.id), c.total, c.isPaid, c.prize])).toEqual([
      ["สมชาย", "x", ["1", "2"], 140, false, 1100],
      ["มาลี", "y", ["3"], 100, true, 0],
    ]);
  });

  it("totals add up to the round total", () => {
    const list = customersWithTotals(orders, []);
    expect(list.reduce((s, c) => s + c.total, 0)).toBe(240);
  });

  it("is empty with no orders", () => {
    expect(customersWithTotals([], ["A"])).toEqual([]);
  });
});

describe("matchesCustomer", () => {
  it("matches part of a name, ignoring case and extra spaces", () => {
    expect(matchesCustomer("ป้าแดง ตลาดเช้า", "ตลาด")).toBe(true);
    expect(matchesCustomer("ป้าแดง ตลาดเช้า", "  ป้าแดง   ตลาด ")).toBe(true);
    expect(matchesCustomer("John Smith", "SMITH")).toBe(true);
    expect(matchesCustomer("มาลี", "สม")).toBe(false);
  });

  it("matches everyone when the search is empty", () => {
    expect(matchesCustomer("มาลี", "")).toBe(true);
    expect(matchesCustomer("มาลี", "   ")).toBe(true);
  });
});

describe("customerHistory", () => {
  const round = (id: string, closedAt: number, orders: Order[], paidCustomers: string[] = []): Round => ({
    ...newRound(id, closedAt - 10),
    closedAt,
    orders,
    paidCustomers,
    results: { top2digit: "45", bot2digit: "", top3digit: "", bot3digit1: "", bot3digit2: "" },
  });

  it("gives the customer's total, prize and paid status in each past round they bought in", () => {
    const history = [
      round("r2", 200, [order({ id: "a", name: "A", number: "45", top: 10 }), order({ id: "b", tm: 2, name: "A", number: "99", bot: 20 })], ["A"]),
      round("r1", 100, [order({ id: "c", name: "B", number: "11", top: 5 })]),
      round("r0", 50, [order({ id: "d", name: "A", number: "12", top: 5 })]),
    ];
    expect(customerHistory(history, "A")).toEqual([
      { roundId: "r2", startedAt: 190, closedAt: 200, entries: 2, sum: 30, prize: 700, isPaid: true },
      { roundId: "r0", startedAt: 40, closedAt: 50, entries: 1, sum: 5, prize: 0, isPaid: false },
    ]);
  });

  it("gives the same answers when asked again, for every customer (rounds are worked out once, Milestone 7)", () => {
    const history = [
      round("r1", 100, [order({ id: "a", name: "A", number: "45", top: 10 }), order({ id: "b", tm: 2, name: "B", number: "45", top: 20 }), order({ id: "c", tm: 3, name: "A", number: "45", top: 5 })], ["B"]),
      round("r0", 50, [order({ id: "d", name: "B", number: "12", bot: 5 })]),
    ];
    const fresh = (name: string) => customerHistory(structuredClone(history), name);
    for (const name of ["A", "B", "A", "C"]) expect(customerHistory(history, name)).toEqual(fresh(name));
    expect(customerHistory(history, "A")).toEqual([{ roundId: "r1", startedAt: 90, closedAt: 100, entries: 1, sum: 15, prize: 1050, isPaid: false }]);
  });

  it("is empty for a customer with no past rounds", () => {
    expect(customerHistory([], "A")).toEqual([]);
    expect(customerHistory([round("r", 1, [order({ name: "B", top: 1 })])], "A")).toEqual([]);
  });
});

describe("unpaid past rounds (2026-12-17)", () => {
  // Draw results that make สมชาย's 3 บน "123" win, to show prizes are not deducted.
  const results = { firstPrize: "456123", top3digit: "123", top2digit: "23", bot2digit: "45", bot3digit1: "", bot3digit2: "" };
  const r1: Round = {
    ...newRound("r1", 100), closedAt: 200, results,
    orders: [
      order({ id: "1", name: "สมชาย", color: "x", number: "123", top: 20, tod: 10 }),
      order({ id: "2", name: "มาลี", color: "y", number: "45", bot: 50 }),
      order({ id: "3", name: "ป้าแดง", color: "z", number: "67", top: 30 }),
    ],
    paidCustomers: ["มาลี"],
  };
  const r2: Round = {
    ...newRound("r2", 10), closedAt: 20,
    orders: [order({ id: "4", name: "สมชาย", color: "x", number: "99", top: 40 }), order({ id: "5", name: "มาลี", color: "y", number: "11", bot: 0 })],
    paidCustomers: [],
  };
  const history = [r1, r2]; // newest first, as stored

  it("lists a customer's unpaid rounds, newest first, purchase total only", () => {
    expect(pastDebts(history, "สมชาย")).toEqual([
      { roundId: "r1", startedAt: 100, closedAt: 200, amount: 30 },
      { roundId: "r2", startedAt: 10, closedAt: 20, amount: 40 },
    ]);
  });

  it("the prize in the same round is not deducted (owner's decision)", () => {
    const line = customerHistory(history, "สมชาย")[0];
    expect(line.prize).toBeGreaterThan(0);
    expect(pastDebts(history, "สมชาย")[0].amount).toBe(30);
  });

  it("paid rounds and rounds with nothing to pay are not debts", () => {
    expect(pastDebts(history, "มาลี")).toEqual([]);
    expect(pastDebts(history, "ไม่มีชื่อ")).toEqual([]);
  });

  it("finds every customer who owes, with totals", () => {
    const d = debtorsOf(history);
    expect([...d.keys()]).toEqual(["สมชาย", "ป้าแดง"]);
    expect(d.get("สมชาย")).toMatchObject({ color: "x", total: 70 });
    expect(d.get("สมชาย")!.rounds.map((r) => r.roundId)).toEqual(["r1", "r2"]);
    expect(d.get("ป้าแดง")).toMatchObject({ total: 30 });
  });

  it("is empty with no history", () => {
    expect(debtorsOf([]).size).toBe(0);
  });
});
