import { PAYOUT_RATES } from "@/domain/rates";
import { Hash } from 'lucide-react';

// Payout rates are fixed (src/domain/rates.ts), so this card is read-only.
export default function RewardsTable() {
    const formattedTable = [
        { label: "3 บน", value: PAYOUT_RATES.topThreeDigit, key: "topThreeDigit" },
        { label: "3 โต๊ด", value: PAYOUT_RATES.todThreeDigit, key: "todThreeDigit" },
        { label: "3 ล่าง", value: PAYOUT_RATES.botThreeDigit, key: "botThreeDigit" },
        { label: "2 บน,ล่าง", value: PAYOUT_RATES.top2Digit, key: "top2Digit" }
    ]

    return (
        <div className="space-y-4">
            {formattedTable.map((row) => (
                <div key={row.key} className="flex items-center justify-between p-4 bg-surface/40 rounded-2xl border border-line/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                            <Hash size={20} />
                        </div>
                        <span className="text-base font-semibold text-ink">{row.label}</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="text-xs font-medium text-ink-3">จ่าย</span>
                        <span className="w-24 px-3 py-2 text-right font-mono font-bold text-success">
                            {row.value}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    )
}
