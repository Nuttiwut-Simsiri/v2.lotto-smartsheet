// Settlement with the dealer, shown on /summary (สรุปการเงิน).
//
// Moved out of src/components/admin/AdminSummaryTable.tsx (commit b9ca85d)
// without changing its behavior. Inputs may be undefined before the stores
// load; the arithmetic then yields NaN exactly as the original did.
// See docs/audit/BUSINESS_LOGIC_MAP.md §6.

/** Agent's commission on total sales. Hard-coded in the original code. */
export const COMMISSION_RATE = 0.20;

export interface Settlement {
  /** ยอดรวมทั้งหมด */
  total: number;
  /** รายได้ (20%) = total × 20 % */
  commission: number;
  /**
   * prizes − total × 80 %.
   * Negative: the agent pays the dealer |value| (จ่ายให้เจ้าเพิ่ม).
   * Zero or positive: the dealer transfers |value| to the agent (เจ้าโอนให้เพิ่ม).
   */
  dealerBalance: number;
  /** ยอดรับปัจจุบัน: amount already received from customers */
  received: number;
  /** ค้างชำระ = total − received */
  outstanding: number;
  /** ยอดถูกหวย: total prizes from the last /payment calculation */
  prizes: number;
}

export function computeSettlement(
  total: number | undefined,
  currentAmount: number | undefined,
  allWinOrders: number | undefined,
): Settlement {
  const t = total as number;
  const nidProfitPercent = COMMISSION_RATE;
  const paiProfitPercent = 1 - COMMISSION_RATE;
  return {
    total: t,
    commission: t * nidProfitPercent,
    dealerBalance: (allWinOrders || 0) - (t * paiProfitPercent),
    received: currentAmount as number,
    outstanding: t - (currentAmount as number),
    prizes: allWinOrders || 0,
  };
}

/** True when the agent must pay the dealer (label "จ่ายให้เจ้าเพิ่ม"). */
export const agentPaysDealer = (s: Settlement) => s.dealerBalance < 0;
