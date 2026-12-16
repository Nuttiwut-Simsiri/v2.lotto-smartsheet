// Characterization tests: they pin the behavior of the code as it was at
// commit b9ca85d. A failing test here means a calculation changed.
import { describe, expect, it } from "vitest";
import { calculatePreviewOrders, consolidateOrders, nPermute } from "./lotteryUtils";
import type { NewOrder, Order } from "@/types/order";

const entry = (overrides: Partial<NewOrder>): NewOrder => ({
  id: "x",
  tm: 1,
  name: "A",
  number: "123",
  price: 10,
  setType: "บน",
  color: "c1",
  ...overrides,
});

const amounts = (orders: Order[]) =>
  orders.map(({ number, top, tod, bot }) => ({ number, top, tod, bot }));

const order = (overrides: Partial<Order>): Order => ({
  id: overrides.number ?? "id",
  tm: 1,
  name: "A",
  number: "12",
  top: 0,
  tod: 0,
  bot: 0,
  sum: 0,
  color: "c1",
  ...overrides,
});

describe("nPermute", () => {
  it.each([
    ["123", ["123", "213", "312", "132", "231", "321"]],
    ["112", ["112", "211", "121"]],
    ["111", ["111"]],
    ["12", ["12", "21"]],
    ["11", ["11"]],
    ["1", ["1"]],
  ])("permutes %s in the current order with duplicates removed", (input, expected) => {
    expect(nPermute(input.split(""))).toEqual(expected);
  });

  it("returns no permutations for an empty number", () => {
    expect(nPermute([])).toEqual([]);
  });

  it("keeps leading zeros", () => {
    expect(nPermute("012".split(""))).toEqual(["012", "102", "201", "021", "120", "210"]);
    expect(nPermute("05".split(""))).toEqual(["05", "50"]);
  });
});

describe("calculatePreviewOrders: standard types", () => {
  it.each([
    ["บน", 10, 0, 0],
    ["โต๊ด", 0, 10, 0],
    ["ล่าง", 0, 0, 10],
    ["บน+ล่าง", 10, 0, 10],
    ["บน+โต๊ด", 10, 10, 0],
    ["บน+ล่าง+โต๊ด", 10, 10, 10],
  ])("%s puts the full price in the matching columns", (setType, top, tod, bot) => {
    const result = calculatePreviewOrders(entry({ setType }), 5, "red");
    expect(amounts(result)).toEqual([{ number: "123", top, tod, bot }]);
  });

  it.each(["", "unknown"])("type %j falls back to บน", (setType) => {
    const result = calculatePreviewOrders(entry({ setType }), 5);
    expect(amounts(result)).toEqual([{ number: "123", top: 10, tod: 0, bot: 0 }]);
  });

  it("copies name, timestamp and colour, starts sum at 0, and gives each order a fresh id", () => {
    const [a] = calculatePreviewOrders(entry({ name: "Bee" }), 42, "hsl(1, 70%, 60%)");
    expect(a).toMatchObject({ name: "Bee", tm: 42, color: "hsl(1, 70%, 60%)", sum: 0 });
    expect(a.id).toEqual(expect.any(String));
    expect(a.id).not.toBe("x");
  });

  it("uses #fefefe when no colour is given", () => {
    expect(calculatePreviewOrders(entry({}), 1)[0].color).toBe("#fefefe");
  });

  it("keeps leading zeros and does not validate the number", () => {
    expect(calculatePreviewOrders(entry({ number: "007" }), 1)[0].number).toBe("007");
    expect(calculatePreviewOrders(entry({ number: "7" }), 1)[0].number).toBe("7");
    expect(calculatePreviewOrders(entry({ number: "" }), 1)[0].number).toBe("");
  });

  it("passes NaN prices through unchanged", () => {
    expect(calculatePreviewOrders(entry({ price: NaN }), 1)[0].top).toBeNaN();
  });
});

describe("calculatePreviewOrders: ชุด (permutation) types", () => {
  it.each([
    ["ชุด (บน)", 10, 0, 0],
    ["ชุด (ล่าง)", 0, 0, 10],
    ["ชุด (โต๊ด)", 0, 10, 0],
    ["ชุด (บน+ล่าง)", 10, 0, 10],
    ["ชุด (บน+โต๊ด)", 10, 10, 0],
    ["ชุด (บน+ล่าง+โต๊ด)", 10, 10, 10],
  ])("%s creates one order per permutation, each with the full price", (setType, top, tod, bot) => {
    const result = calculatePreviewOrders(entry({ setType }), 1);
    expect(amounts(result)).toEqual(
      ["123", "213", "312", "132", "231", "321"].map((number) => ({ number, top, tod, bot })),
    );
  });

  it("creates 3 orders for a number with a repeated digit and 2 for a 2-digit number", () => {
    expect(calculatePreviewOrders(entry({ setType: "ชุด (บน)", number: "112" }), 1)).toHaveLength(3);
    expect(calculatePreviewOrders(entry({ setType: "ชุด (บน)", number: "12" }), 1)).toHaveLength(2);
  });

  it("ชุด (บน+โต๊ด) on 123 at 10 baht totals 120 baht", () => {
    const result = calculatePreviewOrders(entry({ setType: "ชุด (บน+โต๊ด)" }), 1);
    expect(result.reduce((s, o) => s + o.top + o.tod + o.bot, 0)).toBe(120);
  });

  it("creates nothing for an empty number", () => {
    expect(calculatePreviewOrders(entry({ setType: "ชุด (บน)", number: "" }), 1)).toEqual([]);
  });
});

describe("consolidateOrders", () => {
  it("adds amounts of the same name + number + colour and keeps the first id and tm", () => {
    const result = consolidateOrders([
      order({ id: "first", tm: 1, number: "12", top: 10 }),
      order({ id: "second", tm: 2, number: "12", top: 5, tod: 3, bot: 1 }),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: "first", tm: 1, top: 15, tod: 3, bot: 1 });
  });

  it("does not merge across different colours or different names", () => {
    const result = consolidateOrders([
      order({ number: "12", color: "c1", top: 10 }),
      order({ number: "12", color: "c2", top: 10 }),
      order({ number: "12", name: "B", top: 10 }),
    ]);
    expect(result).toHaveLength(3);
  });

  it("treats 12 and 012 as different numbers", () => {
    expect(consolidateOrders([order({ number: "12" }), order({ number: "012" })])).toHaveLength(2);
  });

  it("merges empty names together (key uses 'Unknown')", () => {
    const result = consolidateOrders([order({ name: "", top: 1 }), order({ name: "", top: 2 })]);
    expect(result).toHaveLength(1);
    expect(result[0].top).toBe(3);
  });

  it("does not mutate its input", () => {
    const input = [order({ top: 1 }), order({ top: 2 })];
    consolidateOrders(input);
    expect(input.map((o) => o.top)).toEqual([1, 2]);
  });

  it("keeps first-seen order", () => {
    const result = consolidateOrders([
      order({ number: "99" }),
      order({ number: "11" }),
      order({ number: "99" }),
    ]);
    expect(result.map((o) => o.number)).toEqual(["99", "11"]);
  });
});
