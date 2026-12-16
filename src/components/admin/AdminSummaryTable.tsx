import useCustomStore from "@/hooks/useCustomStore";
import { useMainStore } from "@/hooks/useMainStore";
import { usePrizeTotal } from "@/hooks/usePrizeTotal";
import { agentPaysDealer, computeSettlement } from "@/domain/settlement";
import { ArrowUpRight, ArrowDownRight, CircleDollarSign } from 'lucide-react';

export default function SummaryTable() {
    // B6: computed from the current orders and results, not a stored value
    const allWinOrders = usePrizeTotal()
    const total = useCustomStore(useMainStore, (state: any) => state.total)
    const currentAmount = useCustomStore(useMainStore, (state: any) => state.currentAmount)

    // Settlement rules live in src/domain/settlement.ts (see docs/audit/BUSINESS_LOGIC_MAP.md §6).
    const settlement = computeSettlement(total, currentAmount, allWinOrders)
    const paysDealer = agentPaysDealer(settlement)

    const metrics = [
        { label: "ยอดรวมทั้งหมด", value: total, color: "text-white", icon: CircleDollarSign },
        { label: "รายได้ (20%)", value: settlement.commission, color: "text-emerald-400", icon: ArrowUpRight },
        {
            label: paysDealer ? "จ่ายให้เจ้าเพิ่ม" : "เจ้าโอนให้เพิ่ม",
            value: Math.abs(settlement.dealerBalance),
            color: paysDealer ? "text-purple-400" : "text-blue-400",
            icon: paysDealer ? ArrowDownRight : ArrowUpRight,
            bg: "bg-purple-500/5"
        },
        { label: "ยอดรับปัจจุบัน", value: currentAmount, color: "text-blue-400", icon: CircleDollarSign, bg: "bg-blue-500/10" },
        { label: "ค้างชำระ", value: settlement.outstanding, color: "text-red-400", icon: ArrowDownRight },
        { label: "ยอดถูกหวย", value: settlement.prizes, color: "text-yellow-400", icon: CircleDollarSign },
    ]

    return (
        <div className="space-y-1">
            {metrics.map((item, idx) => (
                <div
                    key={idx}
                    className={`flex items-center justify-between p-3 rounded-xl transition-colors ${item.bg || "hover:bg-zinc-800/30"}`}
                >
                    <div className="flex items-center gap-3">
                        <div className={`p-1.5 rounded-lg ${item.color.replace('text', 'bg')}/10 ${item.color}`}>
                            <item.icon size={16} />
                        </div>
                        <span className="text-sm font-medium text-zinc-400">{item.label}</span>
                    </div>
                    <span className={`text-base font-bold font-mono ${item.color}`}>
                        {item.value?.toLocaleString('th-TH')}
                    </span>
                </div>
            ))}
        </div>
    )
}
