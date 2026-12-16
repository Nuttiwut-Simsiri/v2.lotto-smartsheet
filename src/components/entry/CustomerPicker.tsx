"use client"
import { useMemo } from "react";
import { RefreshCcw } from "lucide-react";
import { useMainStore } from "@/hooks/useMainStore";
import { customerColor } from "@/domain/orders";
import { recentCustomers } from "@/domain/totals";
import { cx } from "@/components/ui/cx";

/** Customer name for the main entry sheet: type a name, or tap a recent customer. */
export function CustomerPicker() {
    const name = useMainStore((s) => s.newOrders.name);
    const formColor = useMainStore((s) => s.newOrders.color);
    const orders = useMainStore((s) => s.orders);
    const staged = useMainStore((s) => s.stagedOrders);
    const editNewOrder = useMainStore((s) => s.editNewOrder);
    const refreshColor = useMainStore((s) => s.refreshColor);

    const recent = useMemo(() => recentCustomers([...orders, ...staged]), [orders, staged]);
    const existing = customerColor([...orders, ...staged], name ?? "");
    const isNew = !!name?.trim() && !existing;
    const dot = existing ?? formColor;

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <label htmlFor="entry-name" className="text-sm font-semibold text-ink-2">ชื่อลูกค้า</label>
                {isNew && (
                    <button type="button" onClick={() => refreshColor()} className="flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-ink-3 hover:bg-surface-2 hover:text-ink">
                        <RefreshCcw size={14} aria-hidden /> สลับสี
                    </button>
                )}
            </div>
            <div className="relative">
                <span aria-hidden className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-line" style={{ backgroundColor: dot }} />
                <input
                    id="entry-name"
                    type="text"
                    autoComplete="off"
                    enterKeyHint="done"
                    placeholder="พิมพ์ชื่อ หรือเลือกด้านล่าง"
                    value={name ?? ""}
                    onChange={(e) => editNewOrder({ name: e.target.value })}
                    className="min-h-12 w-full rounded-2xl border-2 border-line bg-surface-2 py-2 pl-11 pr-4 text-lg text-ink outline-none placeholder:text-ink-4 focus:border-accent"
                />
            </div>
            {recent.length > 0 && (
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="ลูกค้าล่าสุด">
                    {recent.map((c) => {
                        const selected = c.name === name?.trim();
                        return (
                            <button
                                key={c.name}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => editNewOrder({ name: c.name, color: c.color })}
                                style={{ "--customer": c.color } as React.CSSProperties}
                                className={cx(
                                    "flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-sm font-semibold",
                                    selected ? "border-accent bg-accent/15 text-ink" : "border-line bg-surface text-ink-2 hover:bg-surface-2",
                                )}
                            >
                                <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-customer" />
                                {c.name}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
