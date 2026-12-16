import { describe, expect, it } from "vitest";
import {
  evaluateOrder,
  expandHalfPayNumbers,
  findWinningOrders,
  groupWinnersByName,
  totalPrize,
  type DrawResults,
} from "./prize";
import { legacyPrize } from "@/test/legacy/payment.legacy";
import { createRandom, type Random } from "@/test/random";
import type { Order } from "@/types/order";
import type { HPNumbersProps, Rewards } from "@/types/rewards";

const RATES: Rewards = { topThreeDigit: "900", todThreeDigit: "150", botThreeDigit: "450", top2Digit: "90" };
const NO_HALF_PAY: HPNumbersProps = { threeDigit: ["3 บน เต็ง โต๊ด", "", "/"], twoDigit: ["2 บน-ล่าง", "", "/"] };
const halfPay = (three: string, two = ""): HPNumbersProps => ({
  threeDigit: ["3 บน เต็ง โต๊ด", three, "/"],
  twoDigit: ["2 บน-ล่าง", two, "/"],
});
const RESULTS: DrawResults = { top2digit: "45", bot2digit: "67", top3digit: "123", bot3digit1: "888", bot3digit2: "999" };

const order = (o: Partial<Order>): Order => ({
  id: "id", tm: 1, name: "A", number: "00", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o,
});
const prizeOf = (o: Partial<Order>, hp: HPNumbersProps = NO_HALF_PAY, rates: Rewards = RATES) =>
  evaluateOrder(order(o), RESULTS, rates, expandHalfPayNumbers(hp));

describe("winning rules", () => {
  it.each([
    ["2 ตัวบน", { number: "45", top: 10 }, 900, " (บน) 10"],
    ["2 ตัวล่าง uses the 2-digit rate", { number: "67", bot: 10 }, 900, " (ล่าง) 10"],
    ["3 ตัวบน", { number: "123", top: 10 }, 9000, " (บน) 10"],
    ["3 ตัวล่าง (1)", { number: "888", bot: 10 }, 4500, " (ล่าง) 10"],
    ["3 ตัวล่าง (2)", { number: "999", bot: 10 }, 4500, " (ล่าง) 10"],
    ["3 ตัวโต๊ด on a permutation", { number: "312", tod: 10 }, 1500, " (โต๊ด) 10"],
    ["3 ตัวโต๊ด on the exact number", { number: "123", tod: 10 }, 1500, " (โต๊ด) 10"],
  ])("%s", (_label, o, prize, label) => {
    expect(prizeOf(o)).toMatchObject({ win: true, rewardPrice: prize, buyAmountLabel: label, halfPayRate: false });
  });

  it("does not pay a column that was not bought", () => {
    expect(prizeOf({ number: "45", bot: 10 }).win).toBe(false);
    expect(prizeOf({ number: "67", top: 10 }).win).toBe(false);
    expect(prizeOf({ number: "312", top: 10 }).win).toBe(false);
  });

  it("adds 3 ตัวบน and 3 ตัวโต๊ด when both were bought on the exact number", () => {
    expect(prizeOf({ number: "123", top: 10, tod: 10 })).toMatchObject({
      rewardPrice: 10500,
      buyAmountLabel: " (บน) 10 (โต๊ด) 10",
    });
  });

  it("pays 3 ตัวล่าง once even if both bottom results are the same number", () => {
    const win = evaluateOrder(order({ number: "888", bot: 10 }), { ...RESULTS, bot3digit2: "888" }, RATES, []);
    expect(win.rewardPrice).toBe(4500);
  });

  it("never pays 2-digit โต๊ด (bug B7: sold but no payout rule)", () => {
    expect(prizeOf({ number: "21", tod: 10 }).win).toBe(false);
    expect(prizeOf({ number: "45", tod: 10 }).win).toBe(false);
  });

  it("keeps leading zeros: 05 and 5 are different numbers", () => {
    const results = { ...RESULTS, top2digit: "05" };
    expect(evaluateOrder(order({ number: "05", top: 1 }), results, RATES, []).win).toBe(true);
    expect(evaluateOrder(order({ number: "5", top: 1 }), results, RATES, []).win).toBe(false);
  });

  it("fixed (bug B2): a result that has not been entered never matches, even an empty number", () => {
    const empty = { top2digit: "", bot2digit: "", top3digit: "", bot3digit1: "", bot3digit2: "" };
    for (const number of ["", "12", "123"]) {
      expect(evaluateOrder(order({ number, top: 10, tod: 10, bot: 10 }), empty, RATES, []).win).toBe(false);
      expect(evaluateOrder(order({ number, top: 10, tod: 10, bot: 10 }), {}, RATES, []).win).toBe(false);
    }
  });

  it("produces NaN for an empty or non-numeric rate, and parseInt truncates decimals", () => {
    expect(prizeOf({ number: "45", top: 10 }, NO_HALF_PAY, { ...RATES, top2Digit: "" }).rewardPrice).toBeNaN();
    expect(prizeOf({ number: "45", top: 10 }, NO_HALF_PAY, { ...RATES, top2Digit: "abc" }).rewardPrice).toBeNaN();
    expect(prizeOf({ number: "45", top: 10 }, NO_HALF_PAY, { ...RATES, top2Digit: "90.9" }).rewardPrice).toBe(900);
  });
});

describe("half-pay (เลขอั้น)", () => {
  it("expands every listed number to all of its permutations, from both lists", () => {
    expect(expandHalfPayNumbers(halfPay("123", "45"))).toEqual(["123", "213", "312", "132", "231", "321", "45", "54"]);
    expect(expandHalfPayNumbers(halfPay("", ""))).toEqual([]);
    expect(expandHalfPayNumbers(undefined)).toEqual([]);
  });

  it("halves top/bottom prizes when the number itself is listed, including via a permutation", () => {
    expect(prizeOf({ number: "45", top: 10 }, halfPay("", "54"))).toMatchObject({ rewardPrice: 450, halfPayRate: true });
    expect(prizeOf({ number: "123", top: 10 }, halfPay("321"))).toMatchObject({ rewardPrice: 4500, halfPayRate: true });
  });

  it("halves โต๊ด when any permutation of the number is listed", () => {
    expect(prizeOf({ number: "312", tod: 10 }, halfPay("213"))).toMatchObject({ rewardPrice: 750, halfPayRate: true });
  });

  it("checks both lists regardless of number length", () => {
    expect(prizeOf({ number: "45", top: 10 }, halfPay("45"))).toMatchObject({ rewardPrice: 450 });
  });

  it("reports the half-pay flag of the last matching rule only", () => {
    // 3 บน is half-pay because "123" is listed; โต๊ด is also half-pay here.
    expect(prizeOf({ number: "123", top: 1, tod: 1 }, halfPay("123")).halfPayRate).toBe(true);
  });
});

describe("totals and grouping", () => {
  const orders = [
    order({ id: "1", name: "A", number: "45", top: 10 }),
    order({ id: "2", name: "B", number: "123", top: 1, tod: 1 }),
    order({ id: "3", name: "A", number: "888", bot: 2 }),
    order({ id: "4", name: "A", number: "45", top: 1, color: "other" }),
    order({ id: "5", name: "C", number: "11", top: 100 }),
  ];

  it("finds winning orders in input order and sums prizes", () => {
    const winners = findWinningOrders(orders, RESULTS, RATES, NO_HALF_PAY);
    expect(winners.map((w) => w.id)).toEqual(["1", "2", "3", "4"]);
    expect(totalPrize(winners)).toBe(900 + 1050 + 900 + 90);
  });

  it("returns no winners before orders load", () => {
    expect(findWinningOrders(undefined, RESULTS, RATES, NO_HALF_PAY)).toEqual([]);
  });

  it("counts a winner with a NaN prize (invalid rate) as 0 in the total, while its group shows NaN", () => {
    const winners = findWinningOrders(orders, RESULTS, { ...RATES, top2Digit: "" }, NO_HALF_PAY);
    // Only the 2-digit rate is invalid; the 3-digit wins still pay.
    expect(winners.map((w) => w.rewardPrice)).toEqual([NaN, 1050, 900, NaN]);
    expect(totalPrize(winners)).toBe(1950);
    expect(groupWinnersByName(winners).map((g) => g.rewardPrice)).toEqual([NaN, 1050]);
  });

  it("groups by name only, merging same-name customers with different colours", () => {
    const groups = groupWinnersByName(findWinningOrders(orders, RESULTS, RATES, NO_HALF_PAY));
    expect(groups.map(({ name, number, rewardPrice, sum, details }) => ({ name, number, rewardPrice, sum, n: details.length }))).toEqual([
      { name: "A", number: "45 888", rewardPrice: 1890, sum: 900, n: 3 },
      { name: "B", number: "123", rewardPrice: 1050, sum: 1050, n: 1 },
    ]);
  });
});

// ---------------------------------------------------------------------------
// Differential test: the extracted functions must give exactly the same output
// as a verbatim copy of the original page code, on many random inputs.
// The only intended difference is bug B2 (an order with an empty number could
// win while a result was still empty), so the original is given the same
// orders without the empty-number ones: such an order never wins now.
// ---------------------------------------------------------------------------

const DIGITS = ["0", "1", "2", "3"] as const;
const digits = (r: Random, length: number) => Array.from({ length }, () => r.pick(DIGITS)).join("");

function randomNumber(r: Random) {
  return digits(r, r.pick([2, 2, 3, 3, 3, 1, 0]));
}
function randomAmount(r: Random): number {
  return r.pick([0, 0, 0, 5, 10, 20, 1, NaN, undefined as unknown as number, 2.5]);
}
function randomRate(r: Random): string {
  return r.pick(["900", "150", "450", "90", "", "abc", "12.7", "0", undefined as unknown as string]);
}
function randomResult(r: Random, length: number, pool: string[]): string | undefined {
  if (r.chance(0.1)) return undefined;
  if (r.chance(0.1)) return "";
  if (pool.length && r.chance(0.5)) return r.pick(pool);
  return digits(r, length);
}
function randomHalfPayList(r: Random): string {
  const n = r.int(0, 4);
  const parts = Array.from({ length: n }, () => (r.chance(0.15) ? "" : digits(r, r.pick([2, 3]))));
  return parts.join(r.pick([" ", "  "]));
}

describe("extracted prize logic matches the original page code", () => {
  it("on 5,000 random scenarios", () => {
    const r = createRandom(20261216);
    for (let i = 0; i < 5000; i++) {
      const orders: Order[] = Array.from({ length: r.int(0, 12) }, (_, k) => ({
        id: `o${k}`,
        tm: k,
        name: r.pick(["A", "B", "C", ""]),
        number: randomNumber(r),
        top: randomAmount(r),
        tod: randomAmount(r),
        bot: randomAmount(r),
        sum: 0,
        color: r.pick(["c1", "c2"]),
      }));
      const pool = orders.map((o) => o.number);
      const results: DrawResults = {
        top2digit: randomResult(r, 2, pool),
        bot2digit: randomResult(r, 2, pool),
        top3digit: randomResult(r, 3, pool),
        bot3digit1: randomResult(r, 3, pool),
        bot3digit2: randomResult(r, 3, pool),
      };
      const rewards: Rewards | undefined = r.chance(0.05)
        ? undefined
        : { topThreeDigit: randomRate(r), todThreeDigit: randomRate(r), botThreeDigit: randomRate(r), top2Digit: randomRate(r) };
      const hp: HPNumbersProps | undefined = r.chance(0.05)
        ? undefined
        : halfPay(randomHalfPayList(r), randomHalfPayList(r));
      const ordersOrUndefined = r.chance(0.02) ? undefined : orders;

      const legacy = legacyPrize(
        ordersOrUndefined?.filter((o) => o.number !== ""), results.top2digit, results.bot2digit, results.top3digit,
        results.bot3digit1, results.bot3digit2, rewards, hp,
      );
      const winners = findWinningOrders(ordersOrUndefined, results, rewards, hp);

      // The original returns undefined (instead of []) before orders load.
      expect(winners).toStrictEqual(legacy.winOrders ?? []);
      expect(totalPrize(winners)).toStrictEqual(legacy.totalReward);
      expect(groupWinnersByName(winners)).toStrictEqual(legacy.groupedWinners ?? []);
    }
  });
});
