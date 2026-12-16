import { useMemo } from "react";
import { useClientStore } from "@/hooks/useClientStore";
import { useMainStore } from "@/hooks/useMainStore";
import { useRewardnHPStore } from "@/hooks/useRewardStore";
import { findWinningOrders, totalPrize, type DrawResults } from "@/domain/prize";
import { PAYOUT_RATES } from "@/domain/rates";
import type { Order } from "@/types/order";
import type { HPNumbersProps } from "@/types/rewards";

/**
 * Total prize money for the current orders and draw results, computed where it
 * is shown. Bug B6: this used to be a stored number that only updated while
 * /payment was open, so /summary could show a stale figure.
 * Undefined until the stores have loaded in the browser.
 */
export function usePrizeTotal(): number | undefined {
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
    return totalPrize(findWinningOrders(orders, results, PAYOUT_RATES, halfPay));
  }, [orders, top2digit, bot2digit, top3digit, bot3digit1, bot3digit2, halfPay]);
}
