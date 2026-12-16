import { describe, expect, it } from "vitest";
import { orderTotals, recentCustomers } from "./totals";

const o = (number: string, top: number, tod: number, bot: number) => ({ number, top, tod, bot });

describe("orderTotals", () => {
  it("adds up rows by position and by number length", () => {
    expect(orderTotals([o("123", 20, 20, 0), o("45", 50, 0, 50), o("908", 10, 10, 10)])).toEqual({
      entries: 3, total: 170, top: 80, tod: 30, bot: 60, twoDigit: 100, threeDigit: 70,
    });
  });

  it("is all zero for no orders", () => {
    expect(orderTotals([])).toEqual({ entries: 0, total: 0, top: 0, tod: 0, bot: 0, twoDigit: 0, threeDigit: 0 });
  });

  it("counts bad amounts as 0 and malformed numbers only in the total", () => {
    const t = orderTotals([o("12", NaN, 0, 5), o("1234", 7, 0, 0)]);
    expect(t).toMatchObject({ total: 12, twoDigit: 5, threeDigit: 0, top: 7, bot: 5 });
  });
});

describe("recentCustomers", () => {
  it("lists each name once, most recently used first", () => {
    const list = recentCustomers([
      { name: "A", tm: 1, color: "a" },
      { name: "B", tm: 2, color: "b" },
      { name: "A", tm: 5, color: "a" },
      { name: " C ", tm: 3, color: "c" },
    ]);
    expect(list).toEqual([{ name: "A", color: "a" }, { name: "C", color: "c" }, { name: "B", color: "b" }]);
  });
});
