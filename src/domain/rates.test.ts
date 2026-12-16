import { describe, expect, it } from "vitest";
import { PAYOUT_RATES } from "./rates";
import { findWinningOrders, totalPrize } from "./prize";
import type { Order } from "@/types/order";
import type { HPNumbersProps } from "@/types/rewards";

const NO_HALF_PAY: HPNumbersProps = { threeDigit: ["3 บน เต็ง โต๊ด", "", "/"], twoDigit: ["2 บน-ล่าง", "", "/"] };
const RESULTS = { top2digit: "45", bot2digit: "67", top3digit: "123", bot3digit1: "888", bot3digit2: "999" };
const order = (o: Partial<Order>): Order => ({
  id: "id", tm: 1, name: "A", number: "00", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o,
});
const pays = (o: Partial<Order>, hp = NO_HALF_PAY) =>
  totalPrize(findWinningOrders([order(o)], RESULTS, PAYOUT_RATES, hp));

describe("fixed payout rates", () => {
  it("are the values decided on 2026-12-16", () => {
    expect(PAYOUT_RATES).toEqual({ topThreeDigit: "550", todThreeDigit: "100", botThreeDigit: "120", top2Digit: "70" });
  });

  it("cannot be changed at runtime", () => {
    expect(Object.isFrozen(PAYOUT_RATES)).toBe(true);
  });

  it.each([
    ["3 ตัวบน", { number: "123", top: 10 }, 5500],
    ["3 ตัวโต๊ด", { number: "321", tod: 10 }, 1000],
    ["3 ตัวล่าง", { number: "888", bot: 10 }, 1200],
    ["2 ตัวบน", { number: "45", top: 10 }, 700],
    ["2 ตัวล่าง (same rate as 2 ตัวบน)", { number: "67", bot: 10 }, 700],
  ])("%s: 10 baht pays the expected prize", (_label, o, expected) => {
    expect(pays(o)).toBe(expected);
  });

  it("half-pay numbers get half the fixed rate", () => {
    const hp: HPNumbersProps = { threeDigit: ["3 บน เต็ง โต๊ด", "123", "/"], twoDigit: ["2 บน-ล่าง", "", "/"] };
    expect(pays({ number: "123", top: 10 }, hp)).toBe(2750);
    expect(pays({ number: "321", tod: 10 }, hp)).toBe(500);
  });
});
