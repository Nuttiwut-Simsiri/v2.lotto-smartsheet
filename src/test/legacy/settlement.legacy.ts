// @ts-nocheck
// VERBATIM copy of the settlement maths in src/components/admin/AdminSummaryTable.tsx
// at commit b9ca85d (lines 11-15, plus the label/value expressions from lines 21-22),
// wrapped in a function. Generated with `git show`. Frozen reference for
// src/domain/settlement.test.ts. Do not edit or "fix" it.
export function legacySettlement(allWinOrders, total, currentAmount) {
    const nidProfitPercent = 0.20
    const paiProfitPercent = 1 - 0.20
    const nidProfit = total * nidProfitPercent
    const paiProfit = (allWinOrders || 0) - (total * paiProfitPercent)
    const remainAmount = total - currentAmount
  const label = paiProfit < 0 ? "จ่ายให้เจ้าเพิ่ม" : "เจ้าโอนให้เพิ่ม"
  const value = Math.abs(paiProfit)
  return { nidProfit, paiProfit, remainAmount, label, value, prizes: allWinOrders || 0 }
}
