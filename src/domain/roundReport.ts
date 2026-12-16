// Figures for one round, as /summary and /payment show them, computed with the
// same functions. Used by the history page.
import type { HPNumbersProps } from "@/types/rewards";
import { normalizeOrders, summarizeOrders } from "./orders";
import { findWinningOrders, groupWinnersByName, totalPrize } from "./prize";
import { PAYOUT_RATES } from "./rates";
import { computeSettlement, type Settlement } from "./settlement";
import type { HalfPayLists, Round } from "./workspace";

export interface CustomerLine {
  name: string;
  color?: string;
  numbers: string;
  sum: number;
  isPaid: boolean;
  prize: number;
}

export interface RoundReport {
  customers: CustomerLine[];
  settlement: Settlement;
  winnerCount: number;
}

/** Half-pay lists in the shape the prize rules read. */
export function toHPNumbers(halfPay: HalfPayLists): HPNumbersProps {
  return {
    threeDigit: ["3 บน เต็ง โต๊ด", halfPay.threeDigit, "/"],
    twoDigit: ["2 บน-ล่าง", halfPay.twoDigit, "/"],
  };
}

export function roundReport(round: Round): RoundReport {
  const orders = normalizeOrders(round.orders);
  const summary = summarizeOrders(orders, round.paidCustomers, [], () => "");
  const winners = findWinningOrders(orders, round.results, PAYOUT_RATES, toHPNumbers(round.halfPay));
  const prizeByName = new Map(groupWinnersByName(winners).map((g) => [g.name, g.rewardPrice]));
  return {
    customers: summary.summaryOrders.map((s) => ({
      name: s.name,
      color: s.color,
      numbers: s.number,
      sum: s.sum,
      isPaid: s.isPaid,
      prize: prizeByName.get(s.name) ?? 0,
    })),
    settlement: computeSettlement(summary.total, summary.currentAmount, totalPrize(winners)),
    winnerCount: winners.length,
  };
}
