"use client"
import React, { useMemo, useState } from 'react';
import { ChevronRight, Smartphone } from 'lucide-react';
import { useMainStore } from '@/hooks/useMainStore';
import { useMounted } from '@/hooks/useMounted';
import { EmptyState } from "@/components/ui/EmptyState";
import { EditOrderSheet } from "@/components/entry/EditOrderSheet";
import type { Order } from '@/types/order';

const COLS = "grid grid-cols-[3.5rem_1fr_1fr_1fr_1.25rem] items-center gap-2 sm:grid-cols-[5rem_1fr_1fr_1fr_1.25rem]";

/**
 * The round's orders, one card per customer (Milestone 4). Tap a row to
 * change its amounts or delete it.
 */
export const OrderTable = () => {
    // Read the store directly (see useClientStore for why not useCustomStore)
    const orders = useMainStore((state) => state.orders)
    const filterKeyword = useMainStore((state) => state.filterKeyword)
    const mounted = useMounted()
    const [editing, setEditing] = useState<string | null>(null);

    const groups = useMemo(() => {
        const shown = filterKeyword === "ทั้งหมด" ? orders : orders.filter((el) => el.name === filterKeyword);
        const byName = new Map<string, Order[]>();
        for (const o of shown) {
            const list = byName.get(o.name);
            if (list) list.push(o); else byName.set(o.name, [o]);
        }
        return [...byName].map(([name, rows]) => ({
            name,
            color: rows[0].color,
            rows,
            total: rows.reduce((s, o) => s + o.top + o.tod + o.bot, 0),
        }));
    }, [orders, filterKeyword]);

    return (
        <div className="space-y-3">
            <h3 className="text-xl font-display font-semibold text-ink">
                รายการสั่งซื้อ <span className="text-ink-3 text-base font-normal ml-2">({mounted ? orders.length : 0} รายการ)</span>
            </h3>

            {/* Nothing until the stored data has loaded: an empty state shown
                before that would wrongly say there are no orders. */}
            {!mounted ? null : groups.length === 0 ? (
                <div className="glass-card">
                    <EmptyState icon={Smartphone} title={orders.length === 0 ? "ยังไม่มีรายการในงวดนี้" : "ไม่มีรายการของลูกค้าคนนี้"}>
                        {orders.length === 0 ? <>กด &quot;เพิ่ม&quot; ด้านบนเพื่อบันทึกรายการแรก</> : <>เลือก &quot;ทั้งหมดทุกรายชื่อ&quot; เพื่อดูรายการทั้งหมด</>}
                    </EmptyState>
                </div>
            ) : (
                <div className="space-y-3">
                    {groups.map((g) => (
                        <section key={g.name} aria-label={`รายการของ ${g.name}`} className="glass-card overflow-hidden" style={{ "--customer": g.color } as React.CSSProperties}>
                            <header className="customer-head flex items-center gap-2 border-b border-line bg-surface-2/50 px-4 py-2.5">
                                <span aria-hidden className="h-3 w-3 shrink-0 rounded-full bg-customer" />
                                <h4 className="min-w-0 flex-1 truncate font-bold text-customer">{g.name}</h4>
                                <span className="shrink-0 text-sm text-ink-3">{g.rows.length} เลข ·</span>
                                <span className="shrink-0 font-bold text-ink">{g.total.toLocaleString()} บาท</span>
                            </header>
                            <div className={`${COLS} px-4 pt-2 text-xs font-semibold text-ink-3`} aria-hidden>
                                <span>เลข</span><span className="text-right">บน</span><span className="text-right">โต๊ด</span><span className="text-right">ล่าง</span><span />
                            </div>
                            <ul>
                                {g.rows.map((o) => (
                                    <li key={o.id}>
                                        <button
                                            type="button"
                                            onClick={() => setEditing(o.id)}
                                            aria-label={`แก้ไขเลข ${o.number} ของ ${o.name}`}
                                            className={`${COLS} min-h-12 w-full px-4 text-left hover:bg-surface-2 focus-visible:bg-surface-2`}
                                        >
                                            <span className="font-mono text-lg font-bold text-accent">{o.number}</span>
                                            <Amount value={o.top} />
                                            <Amount value={o.tod} />
                                            <Amount value={o.bot} />
                                            <ChevronRight size={18} className="text-ink-4" aria-hidden />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            )}

            <EditOrderSheet orderId={editing} onDone={() => setEditing(null)} />
        </div>
    );
};

function Amount({ value }: { value: number }) {
    return <span className={`text-right font-mono ${value > 0 ? "text-ink" : "text-ink-4"}`}>{value > 0 ? value.toLocaleString() : "-"}</span>;
}
