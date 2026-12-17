import { useClientStore } from "@/hooks/useClientStore";
import { useMainStore } from "@/hooks/useMainStore";
import { SummaryTableRow } from "./SummaryTableRow";
import { SummaryCard } from "./SummaryCard";
import type { SummaryOrder } from "@/types/order";
import { useBillSheet } from "../payment/useBillSheet";
import { usePaidPrompt } from "../customers/usePaidPrompt";

export default function SummaryTable({ headers }: { headers: string[] }) {
    const summaryOrders = useClientStore(useMainStore, (state: any) => state.summaryOrders)
    const markPaid = useMainStore((state) => state.onPaidOrder)
    const { openBill, billSheet } = useBillSheet()
    const { askPaid, paidPrompt } = usePaidPrompt()

    const rows: SummaryOrder[] = (summaryOrders ?? []).filter((el: SummaryOrder) => el.name)
    // Ticking paid asks about earlier unpaid rounds first, as on the customer page (2026-12-17)
    const onPaidOrder = (checked: boolean, id: string) => {
        const name = rows.find((el) => el.id === id)?.name
        if (name) askPaid(name, checked, () => markPaid(checked, id))
        else markPaid(checked, id)
    }

    return (
        <div className="w-full">
            {/* Phones: one card per customer (Milestone 6) */}
            <ul className="divide-y divide-line/50 sm:hidden">
                {rows.map((el) => (
                    <SummaryCard key={el.id} el={el} onViewDetails={openBill} onPaidOrder={onPaidOrder} />
                ))}
            </ul>

            {/* From sm up: the table (no longer wider than the screen) */}
            <div className="hidden sm:block">
                {/* Table Header */}
                <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1.2fr_0.5fr] bg-surface/50 p-4 border-b border-line">
                    {headers.map((h, i) => (
                        <div key={i} className="text-xs sm:text-xs font-bold text-ink-3 text-center first:text-left first:px-2">
                            {h}
                        </div>
                    ))}
                </div>

                {/* Table Body */}
                <div className="divide-y divide-line/50">
                    {rows.map((el) => (
                        <SummaryTableRow
                            key={el.id}
                            el={el}
                            onViewDetails={openBill}
                            onPaidOrder={onPaidOrder}
                        />
                    ))}
                </div>
            </div>

            {/* Numbers Detail Modal */}
            {billSheet}
            {paidPrompt}
        </div>
    )
}