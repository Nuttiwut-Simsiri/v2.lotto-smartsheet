"use client"
import { X, ListChecks } from "lucide-react";
import { useMainStore } from "@/hooks/useMainStore";
import { orderTotals } from "@/domain/totals";

/** Entries waiting for "บันทึก", newest first. */
export function PendingList() {
    const staged = useMainStore((s) => s.stagedOrders);
    const removeStagedOrder = useMainStore((s) => s.removeStagedOrder);
    const clearStagedOrders = useMainStore((s) => s.clearStagedOrders);
    const totals = orderTotals(staged);

    return (
        <section aria-labelledby="pending-title" className="space-y-2">
            <div className="flex items-center justify-between gap-2">
                <h3 id="pending-title" className="text-sm font-semibold text-ink-2">
                    รอบันทึก {staged.length} รายการ · {totals.total.toLocaleString()} บาท
                </h3>
                {staged.length > 0 && (
                    <button type="button" onClick={() => clearStagedOrders()} className="min-h-11 rounded-lg px-2 text-sm font-medium text-ink-3 hover:bg-danger/10 hover:text-danger">
                        ล้างทั้งหมด
                    </button>
                )}
            </div>
            {staged.length === 0 ? (
                <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-6 text-sm text-ink-3">
                    <ListChecks size={20} aria-hidden /> รายการที่กด &quot;เพิ่ม&quot; จะมาอยู่ตรงนี้ก่อนบันทึก
                </div>
            ) : (
                <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
                    {[...staged].reverse().map((o) => (
                        <li key={o.id} className="flex items-center gap-2 py-1.5 pl-3 pr-1" style={{ "--customer": o.color } as React.CSSProperties}>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-customer">
                                    <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-customer" />
                                    <span className="truncate">{o.name}</span>
                                </div>
                                <div className="flex flex-wrap items-baseline gap-x-3">
                                    <span className="font-mono text-lg font-bold text-accent">{o.number}</span>
                                    <span className="text-sm text-ink-2">{amountText(o)}</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => removeStagedOrder(o.id)}
                                aria-label={`เอาเลข ${o.number} ของ ${o.name} ออก`}
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-3 hover:bg-danger/10 hover:text-danger"
                            >
                                <X size={18} aria-hidden />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

/** "บน 20 · โต๊ด 20" (zero amounts left out). */
export function amountText(o: { top: number; tod: number; bot: number }): string {
    return [["บน", o.top], ["โต๊ด", o.tod], ["ล่าง", o.bot]]
        .filter(([, v]) => Number(v) > 0)
        .map(([label, v]) => `${label} ${Number(v).toLocaleString()}`)
        .join(" · ");
}
