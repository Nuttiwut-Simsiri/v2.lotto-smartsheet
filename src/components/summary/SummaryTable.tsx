import { useClientStore } from "@/hooks/useClientStore";
import { useMainStore } from "@/hooks/useMainStore";
import { SummaryTableRow } from "./SummaryTableRow";
import { useBillSheet } from "../payment/useBillSheet";

export default function SummaryTable({ headers }: { headers: string[] }) {
    const summaryOrders = useClientStore(useMainStore, (state: any) => state.summaryOrders)
    const onPaidOrder = useMainStore((state) => state.onPaidOrder)
    const { openBill, billSheet } = useBillSheet()

    return (
        <div className="w-full">
            <div className="overflow-x-auto">
                <div className="min-w-[780px]">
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
                        {summaryOrders?.filter((el: any) => el.name).map((el: any) => (
                            <SummaryTableRow
                                key={el.id}
                                el={el}
                                onViewDetails={openBill}
                                onPaidOrder={onPaidOrder}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Numbers Detail Modal */}
            {billSheet}
        </div>
    )
}