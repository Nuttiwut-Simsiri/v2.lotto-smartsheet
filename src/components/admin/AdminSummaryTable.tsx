import { useClientStore } from "@/hooks/useClientStore";
import { useMainStore } from "@/hooks/useMainStore";
import { usePrizeTotal } from "@/hooks/usePrizeTotal";
import { agentPaysDealer, computeSettlement } from "@/domain/settlement";
import { ArrowUpRight, ArrowDownRight, CircleDollarSign } from 'lucide-react';

export default function SummaryTable() {
    // B6: computed from the current orders and results, not a stored value
    const allWinOrders = usePrizeTotal()
    const total = useClientStore(useMainStore, (state: any) => state.total)
    const currentAmount = useClientStore(useMainStore, (state: any) => state.currentAmount)

    // Settlement rules live in src/domain/settlement.ts (see docs/audit/BUSINESS_LOGIC_MAP.md §6).
    const settlement = computeSettlement(total, currentAmount, allWinOrders)
    const paysDealer = agentPaysDealer(settlement)

    const metrics = [
        { label: "ยอดรวมทั้งหมด", value: total, color: "text-ink", tint: "bg-ink/10", icon: CircleDollarSign },
        { label: "รายได้ (20%)", value: settlement.commission, color: "text-success", tint: "bg-success/10", icon: ArrowUpRight },
        {
            label: paysDealer ? "จ่ายให้เจ้าเพิ่ม" : "เจ้าโอนให้เพิ่ม",
            value: Math.abs(settlement.dealerBalance),
            color: paysDealer ? "text-info" : "text-accent",
            tint: paysDealer ? "bg-info/10" : "bg-accent/10",
            icon: paysDealer ? ArrowDownRight : ArrowUpRight,
            bg: "bg-info/5"
        },
        { label: "ยอดรับปัจจุบัน", value: currentAmount, color: "text-accent", tint: "bg-accent/10", icon: CircleDollarSign, bg: "bg-accent/10" },
        { label: "ค้างชำระ", value: settlement.outstanding, color: "text-danger", tint: "bg-danger/10", icon: ArrowDownRight },
        { label: "ยอดถูกหวย", value: settlement.prizes, color: "text-warning", tint: "bg-warning/10", icon: CircleDollarSign },
    ]

    return (
        <div className="space-y-1">
            {metrics.map((item, idx) => (
                <div
                    key={idx}
                    className={`flex items-center justify-between p-3 rounded-xl transition-colors ${item.bg || "hover:bg-surface-2/30"}`}
                >
                    <div className="flex items-center gap-3">
                        <div className={`p-1.5 rounded-lg ${item.tint} ${item.color}`}>
                            <item.icon size={16} aria-hidden />
                        </div>
                        <span className="text-sm font-medium text-ink-2">{item.label}</span>
                    </div>
                    <span className={`text-base font-bold font-mono ${item.color}`}>
                        {item.value?.toLocaleString('th-TH')}
                    </span>
                </div>
            ))}
        </div>
    )
}
