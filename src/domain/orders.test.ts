import { describe, expect, it } from "vitest";
import {
  cleanAmount,
  customerColor,
  customerName,
  customersOf,
  mergePaidMarks,
  normalizeOrders,
  summarizeOrders,
  UNNAMED_CUSTOMER,
} from "./orders";
import { legacyArrange, legacySummarize } from "@/test/legacy/store.legacy";
import { createRandom, type Random } from "@/test/random";
import type { Order, SummaryOrder } from "@/types/order";

const order = (o: Partial<Order>): Order => ({
  id: "id", tm: 1, name: "A", number: "12", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o,
});

describe("customer identity", () => {
  it("is the trimmed name; an empty name is ไม่ระบุชื่อ", () => {
    expect(customerName(" A ")).toBe("A");
    expect(customerName("")).toBe(UNNAMED_CUSTOMER);
    expect(customerName("   ")).toBe(UNNAMED_CUSTOMER);
    expect(customerName(undefined)).toBe(UNNAMED_CUSTOMER);
  });

  it("looks up an existing customer's colour by name", () => {
    const orders = [order({ name: "A", color: "c1" }), order({ name: "B", color: "c2" })];
    expect(customerColor(orders, " B")).toBe("c2");
    expect(customerColor(orders, "Z")).toBeUndefined();
  });
});

describe("cleanAmount", () => {
  it.each([
    [10, 10], [2.5, 2.5], [0, 0], [NaN, 0], [Infinity, 0], [undefined, 0], [null, 0], ["15", 15], ["", 0], ["x", 0],
  ])("%s → %s", (input, expected) => {
    expect(cleanAmount(input)).toBe(expected);
  });
});

describe("normalizeOrders", () => {
  it("gives every order of a name the colour of its first order and merges repeated numbers", () => {
    const result = normalizeOrders([
      order({ id: "1", tm: 1, name: "A", number: "12", top: 10, color: "c1" }),
      order({ id: "2", tm: 2, name: "B", number: "12", top: 1, color: "cB" }),
      order({ id: "3", tm: 3, name: "A ", number: "12", bot: 5, color: "c2" }),
      order({ id: "4", tm: 4, name: "A", number: "34", top: 2, color: "c3" }),
    ]);
    expect(result.map(({ id, name, number, top, bot, color }) => ({ id, name, number, top, bot, color }))).toEqual([
      { id: "1", name: "A", number: "12", top: 10, bot: 5, color: "c1" },
      { id: "4", name: "A", number: "34", top: 2, bot: 0, color: "c1" },
      { id: "2", name: "B", number: "12", top: 1, bot: 0, color: "cB" },
    ]);
  });

  it("does not change its input", () => {
    const input = [order({ name: " A", top: NaN })];
    const copy = structuredClone(input);
    normalizeOrders(input);
    expect(input).toEqual(copy);
  });

  it("keeps each customer's numbers in the order they were typed (the bill lists them this way)", () => {
    const out = normalizeOrders([
      order({ id: "a", tm: 50, name: "A", number: "99" }),
      order({ id: "b", tm: 10, name: "A", number: "11" }),
      order({ id: "c", tm: 30, name: "B", number: "33" }),
      order({ id: "d", tm: 40, name: "A", number: "44" }),
      // several numbers saved at once share a time: kept in the order they were added
      order({ id: "e", tm: 60, name: "A", number: "36" }),
      order({ id: "f", tm: 60, name: "A", number: "63" }),
    ]);
    expect(out.filter((o) => o.name === "A").map((o) => o.number)).toEqual(["11", "44", "99", "36", "63"]);
  });
});

describe("summarizeOrders", () => {
  it("totals each customer, puts the subtotal on the last row, and counts paid customers", () => {
    const orders = normalizeOrders([
      order({ id: "1", tm: 1, name: "A", number: "12", top: 10 }),
      order({ id: "2", tm: 2, name: "B", number: "34", bot: 5 }),
      order({ id: "3", tm: 3, name: "A", number: "56", tod: 1 }),
    ]);
    const s = summarizeOrders(orders, ["B", "gone"], [], () => "new");
    expect(s.orders.map((o) => [o.name, o.number, o.sum])).toEqual([["A", "12", 0], ["A", "56", 11], ["B", "34", 5]]);
    expect(s.summaryOrders.map(({ name, number, sum, isPaid }) => ({ name, number, sum, isPaid }))).toEqual([
      { name: "A", number: "12 56", sum: 11, isPaid: false },
      { name: "B", number: "34", sum: 5, isPaid: true },
    ]);
    expect(s.paidCustomers).toEqual(["B"]);
    expect([s.total, s.currentAmount]).toEqual([16, 5]);
  });

  it("keeps a customer's summary id", () => {
    const prev = [{ id: "keep", name: "A" } as SummaryOrder];
    expect(summarizeOrders([order({ name: "A" })], [], prev).summaryOrders[0].id).toBe("keep");
  });

  it("returns empty totals for no orders", () => {
    expect(summarizeOrders([], ["A"])).toEqual({ orders: [], summaryOrders: [], paidCustomers: [], total: 0, currentAmount: 0 });
  });
});

describe("mergePaidMarks", () => {
  it("marks a merged customer paid only if every part was paid", () => {
    expect(mergePaidMarks([
      { name: "A", isPaid: true }, { name: "A", isPaid: false },
      { name: "B", isPaid: true }, { name: " B", isPaid: true },
      { name: "", isPaid: true },
    ])).toEqual(["B", UNNAMED_CUSTOMER]);
  });
});

// ---------------------------------------------------------------------------
// Random checks
// ---------------------------------------------------------------------------

const NAMES = ["A", "B", "C", "D"];
const colourOf = (name: string) => `c-${name}`;
const digits = (r: Random, n: number) => Array.from({ length: n }, () => r.pick(["0", "1", "2"])).join("");

describe("on data the old code already handled correctly, nothing changes", () => {
  // Non-empty names, one colour per name, finite amounts: the cases where the
  // old name + colour identity and name-only identity agree.
  it("matches the original arrangement and totals on 3,000 random lists", () => {
    const r = createRandom(20261217);
    for (let i = 0; i < 3000; i++) {
      const orders: Order[] = Array.from({ length: r.int(0, 15) }, (_, k) => {
        const name = r.pick(NAMES);
        return order({
          id: `o${k}`, tm: r.int(0, 20), name, color: colourOf(name),
          number: digits(r, r.pick([2, 3])),
          top: r.pick([0, 5, 10]), tod: r.pick([0, 1]), bot: r.pick([0, 20]), sum: r.pick([0, 7]),
        });
      });
      const prev: SummaryOrder[] = NAMES.filter(() => r.chance(0.5)).map((name) => ({
        id: `s-${name}`, name, color: colourOf(name), number: "", top: 0, tod: 0, bot: 0, sum: 0, isPaid: r.chance(0.5),
      }));
      const paid = prev.filter((s) => s.isPaid).map((s) => s.name);

      const expected = legacyArrange(structuredClone(orders));
      const arranged = normalizeOrders(orders);
      expect(arranged).toEqual(expected.orders);
      expect(customersOf(arranged).map((o) => o.name)).toEqual(expected.uniqOrder.map((o: Order) => o.name));

      const oldSummary = legacySummarize(arranged, prev);
      const newSummary = summarizeOrders(arranged, paid, prev, () => "new");
      expect(newSummary.orders).toEqual(oldSummary.orders);
      expect(newSummary.total).toBe(oldSummary.total);
      expect(newSummary.currentAmount).toBe(oldSummary.currentAmount);
      const strip = (list: SummaryOrder[]) =>
        list.map(({ id, ...rest }) => ({ ...rest, id: prev.some((p) => p.id === id) ? id : "new" }));
      expect(strip(newSummary.summaryOrders)).toEqual(strip(oldSummary.summaryOrders));
    }
  });
});

describe("on messy data", () => {
  it("keeps every baht, gives each name one colour, and is stable (3,000 random lists)", () => {
    const r = createRandom(424242);
    const amounts = [0, 5, 10, NaN, undefined as unknown as number, 2.5, "15" as unknown as number];
    for (let i = 0; i < 3000; i++) {
      const orders: Order[] = Array.from({ length: r.int(0, 15) }, (_, k) => order({
        id: `o${k}`, tm: r.int(0, 20),
        name: r.pick(["A", " A", "B", "", "  "]),
        color: r.pick(["c1", "c2", ""]),
        number: digits(r, r.pick([2, 3])),
        top: r.pick(amounts), tod: r.pick(amounts), bot: r.pick(amounts),
      }));
      const money = (list: Order[]) =>
        list.reduce((acc, o) => acc + cleanAmount(o.top) + cleanAmount(o.tod) + cleanAmount(o.bot), 0);

      const normalized = normalizeOrders(orders);
      expect(money(normalized)).toBeCloseTo(money(orders), 9);
      expect(summarizeOrders(normalized, []).total).toBeCloseTo(money(orders), 9);
      expect(normalizeOrders(normalized)).toEqual(normalized);

      const colours = new Map<string, Set<string>>();
      const keys = new Set<string>();
      for (const o of normalized) {
        expect(o.name).toBe(o.name.trim());
        expect(o.name).not.toBe("");
        colours.set(o.name, (colours.get(o.name) ?? new Set()).add(o.color));
        keys.add(`${o.name}|${o.number}`);
      }
      for (const set of colours.values()) expect(set.size).toBe(1);
      expect(keys.size).toBe(normalized.length);
    }
  });
});
