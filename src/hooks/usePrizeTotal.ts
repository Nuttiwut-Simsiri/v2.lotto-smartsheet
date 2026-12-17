import { useMemo } from "react";
import { useClientStore } from "@/hooks/useClientStore";
import { useMainStore } from "@/hooks/useMainStore";
import { useRewardnHPStore } from "@/hooks/useRewardStore";
import { findWinningOrders, groupWinnersByName, totalPrize, type DrawResults, type WinOrder } from "@/domain/prize";
import { PAYOUT_RATES } from "@/domain/rates";
import type { Order } from "@/types/order";
import type { HPNumbersProps } from "@/types/rewards";

/**
 * The last answer, shared by every screen that shows prizes (Milestone 7):
 * the list, an open customer page and the summary each worked it out again.
 * Same inputs (the very same order list, results and half-pay lists) give
 * the same answer, so it is reused.
 */
let last: { orders: Order[]; results: DrawResults; halfPay: HPNumbersProps | undefined; winners: WinOrder[] } | null = null;
function winningOrders(orders: Order[], results: DrawResults, halfPay: HPNumbersProps | undefined): WinOrder[] {
  const same = last && last.orders === orders && last.halfPay === halfPay &&
    (Object.keys(results) as (keyof DrawResults)[]).every((k) => last!.results[k] === results[k]);
  if (!same) last = { orders, results, halfPay, winners: findWinningOrders(orders, results, PAYOUT_RATES, halfPay) };
  return last!.winners;
}

/** This round's winning orders with the results entered so far; undefined until the stores have loaded. */
function useWinningOrders(): WinOrder[] | undefined {
  const orders = useClientStore(useMainStore, (s: { orders: Order[] }) => s.orders);
  const top2digit = useClientStore(useRewardnHPStore, (s) => s.topTwoDigit);
  const bot2digit = useClientStore(useRewardnHPStore, (s) => s.botTwoDigit);
  const top3digit = useClientStore(useRewardnHPStore, (s) => s.topThreeDigit);
  const bot3digit1 = useClientStore(useRewardnHPStore, (s) => s.botThreeDigit1);
  const bot3digit2 = useClientStore(useRewardnHPStore, (s) => s.botThreeDigit2);
  const halfPay = useClientStore(useRewardnHPStore, (s: { HPNumbers: HPNumbersProps }) => s.HPNumbers);

  return useMemo(() => {
    if (!orders) return undefined;
    const results: DrawResults = { top2digit, bot2digit, top3digit, bot3digit1, bot3digit2 };
    return winningOrders(orders, results, halfPay);
  }, [orders, top2digit, bot2digit, top3digit, bot3digit1, bot3digit2, halfPay]);
}

/**
 * Total prize money for the current orders and draw results, computed where it
 * is shown. Bug B6: this used to be a stored number that only updated while
 * /payment was open, so /summary could show a stale figure.
 * Undefined until the stores have loaded in the browser.
 */
export function usePrizeTotal(): number | undefined {
  const winners = useWinningOrders();
  return useMemo(() => (winners ? totalPrize(winners) : undefined), [winners]);
}

/** Prize per customer name, same rules as /payment (Milestone 5). Empty until loaded. */
export function usePrizeByName(): ReadonlyMap<string, number> {
  const winners = useWinningOrders();
  return useMemo(
    () => new Map((winners ? groupWinnersByName(winners) : []).map((g) => [g.name, g.rewardPrice])),
    [winners],
  );
}
