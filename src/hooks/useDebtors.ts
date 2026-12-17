import { useMemo } from "react"
import { debtorsOf, type Debtor } from "@/domain/customers"
import { useRoundStore } from "./useRoundStore"

/** Customers who still owe for a closed round, by name (src/domain/customers.ts). */
export function useDebtors(): ReadonlyMap<string, Debtor> {
    const history = useRoundStore((s) => s.history)
    return useMemo(() => debtorsOf(history), [history])
}
