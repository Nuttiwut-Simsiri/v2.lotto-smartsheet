// Prize calculation for the /payment page.
//
// Moved out of src/app/payment/page.tsx (commit b9ca85d). The original
// expressions are kept on purpose, including loose equality (==), parseInt on
// rate strings, and the `|| 0` fallbacks. src/domain/prize.test.ts compares this
// module with a verbatim copy of the original code on random inputs.
//
// One deliberate change (bug B2, approved 2026-12-16): a result that has not
// been entered yet ("" or missing) never matches, so an order with an empty
// number can no longer win.
// See docs/audit/BUSINESS_LOGIC_MAP.md §5 for the rules in plain language.
import { nPermute } from "@/utils/lotteryUtils";
import type { Order } from "@/types/order";
import type { HPNumbersProps, Rewards } from "@/types/rewards";

/** Draw results as entered on /payment. Undefined until the store has loaded. */
export interface DrawResults {
  top2digit?: string;
  bot2digit?: string;
  top3digit?: string;
  bot3digit1?: string;
  bot3digit2?: string;
}

export interface WinInfo {
  win: boolean;
  /** e.g. " (บน) 10 (โต๊ด) 10": one segment per matched rule, in rule order. */
  buyAmountLabel: string;
  rewardPrice: number;
  /** Half-pay flag of the last rule that matched. */
  halfPayRate: boolean;
}

export type WinOrder = Order & WinInfo;

export interface WinnerGroup {
  name: string;
  /** Distinct winning numbers, space-separated, in first-seen order. */
  number: string;
  rewardPrice: number;
  /** Same as rewardPrice at creation; used by the congratulation slip. */
  sum: number;
  details: WinOrder[];
}

/**
 * Every number in both half-pay lists, expanded to all of its permutations
 * (entering "12" makes both 12 and 21 half-pay).
 */
export function expandHalfPayNumbers(halfPay: HPNumbersProps | undefined): string[] {
  const listed = [
    ...(halfPay?.threeDigit?.[1]?.split(" ") || []),
    ...(halfPay?.twoDigit?.[1]?.split(" ") || []),
  ];
  return listed.map((n) => nPermute([...n])).flat();
}

const rate = (value: string | undefined) => parseInt(value as string);

/** True when the result has been entered and equals the order's number. */
const hit = (number: string, result: string | undefined) => !!result && number == result;

/** Applies every winning rule to one order. Matching rules add up. */
export function evaluateOrder(
  order: Order,
  results: DrawResults,
  rewards: Rewards | undefined,
  halfPayNumbers: string[],
): Order & WinInfo {
  let winInfo: WinInfo = { win: false, buyAmountLabel: ``, rewardPrice: 0, halfPayRate: false };
  const setNumbers = nPermute([...order.number]);
  const payRate = halfPayNumbers.includes(order.number) ? 0.5 : 1;

  // 2 ตัวบน
  if (order.top > 0 && hit(order.number, results.top2digit)) {
    winInfo = {
      win: true, buyAmountLabel: `${winInfo.buyAmountLabel} (บน) ${order.top}`,
      rewardPrice: order.top * (payRate * rate(rewards?.top2Digit)) + winInfo.rewardPrice,
      halfPayRate: payRate == 0.5,
    };
  }
  // 2 ตัวล่าง: paid at the shared 2-digit rate (rewards.top2Digit)
  if (order.bot > 0 && hit(order.number, results.bot2digit)) {
    winInfo = {
      win: true, buyAmountLabel: `${winInfo.buyAmountLabel} (ล่าง) ${order.bot}`,
      rewardPrice: order.bot * (payRate * rate(rewards?.top2Digit)) + winInfo.rewardPrice,
      halfPayRate: payRate == 0.5,
    };
  }
  // 3 ตัวบน
  if (order.top > 0 && hit(order.number, results.top3digit)) {
    winInfo = {
      win: true, buyAmountLabel: `${winInfo.buyAmountLabel} (บน) ${order.top}`,
      rewardPrice: order.top * (payRate * rate(rewards?.topThreeDigit)) + winInfo.rewardPrice,
      halfPayRate: payRate == 0.5,
    };
  }
  // 3 ตัวล่าง: either of the two results, paid once
  if (order.bot > 0 && (hit(order.number, results.bot3digit1) || hit(order.number, results.bot3digit2))) {
    winInfo = {
      win: true, buyAmountLabel: `${winInfo.buyAmountLabel} (ล่าง) ${order.bot}`,
      rewardPrice: order.bot * (payRate * rate(rewards?.botThreeDigit)) + winInfo.rewardPrice,
      halfPayRate: payRate == 0.5,
    };
  }
  // 3 ตัวโต๊ด: any permutation of the number equals 3 ตัวบน; half-pay if any
  // permutation is on the half-pay list
  if (order.tod > 0 && !!results.top3digit && setNumbers.includes(results.top3digit)) {
    const payRateTod = setNumbers.filter((num) => halfPayNumbers.includes(num)).length > 0 ? 0.5 : 1;
    winInfo = {
      win: true, buyAmountLabel: `${winInfo.buyAmountLabel} (โต๊ด) ${order.tod}`,
      rewardPrice: order.tod * (payRateTod * rate(rewards?.todThreeDigit)) + winInfo.rewardPrice,
      halfPayRate: payRateTod == 0.5,
    };
  }
  return { ...order, ...winInfo };
}

/** Winning orders, in the same order as the input. */
export function findWinningOrders(
  orders: Order[] | undefined,
  results: DrawResults,
  rewards: Rewards | undefined,
  halfPay: HPNumbersProps | undefined,
): WinOrder[] {
  if (!orders) return [];
  const halfPayNumbers = expandHalfPayNumbers(halfPay);
  return orders.map((order) => evaluateOrder(order, results, rewards, halfPayNumbers)).filter((o) => o.win);
}

/** Sum of prizes. A winner whose prize is NaN (invalid rate) counts as 0. */
export function totalPrize(winOrders: WinOrder[]): number {
  return winOrders.reduce((acc, obj) => acc + (obj.rewardPrice || 0), 0) || 0;
}

/** Groups winners by customer name only (not name + colour), in first-seen order. */
export function groupWinnersByName(winOrders: WinOrder[]): WinnerGroup[] {
  return winOrders.reduce((acc: WinnerGroup[], current) => {
    const existing = acc.find((item) => item.name === current.name);
    if (existing) {
      existing.rewardPrice += current.rewardPrice;
      const nums = existing.number.split(" ");
      if (!nums.includes(current.number)) {
        existing.number += ` ${current.number}`;
      }
      existing.details.push(current);
    } else {
      acc.push({
        name: current.name,
        number: current.number,
        rewardPrice: current.rewardPrice,
        sum: current.rewardPrice,
        details: [current],
      });
    }
    return acc;
  }, []);
}
