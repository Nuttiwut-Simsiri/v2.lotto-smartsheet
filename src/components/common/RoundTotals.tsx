"use client"
import { useMemo } from "react";
import { useMainStore } from "@/hooks/useMainStore";
import { useMounted } from "@/hooks/useMounted";
import { orderTotals } from "@/domain/totals";

/** This round's purchase totals (Milestone 4): updates as orders change. */
export function RoundTotals() {
    const orders = useMainStore((s) => s.orders);
    const mounted = useMounted();
    const t = useMemo(() => orderTotals(mounted ? orders : []), [orders, mounted]);
    const fmt = (n: number) => (mounted ? n.toLocaleString() : "–");

    return (
        <section aria-label="ยอดซื้องวดนี้" className="glass-card grid grid-cols-2 gap-px overflow-hidden bg-line p-0 sm:grid-cols-4">
            <Stat label="ยอดรวม" value={`${fmt(t.total)} บาท`} strong />
            <Stat label="จำนวนรายการ" value={fmt(t.entries)} />
            <Stat label="2 ตัว / 3 ตัว" value={`${fmt(t.twoDigit)} / ${fmt(t.threeDigit)}`} />
            <Stat label="บน / โต๊ด / ล่าง" value={`${fmt(t.top)} / ${fmt(t.tod)} / ${fmt(t.bot)}`} />
        </section>
    );
}

function Stat({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
    return (
        <div className={strong ? "stat-hero bg-surface px-4 py-3" : "bg-surface px-4 py-3"}>
            <div className="text-xs font-medium text-ink-3">{label}</div>
            <div className={strong ? "text-xl font-bold text-ink" : "font-mono text-base font-semibold text-ink"}>{value}</div>
        </div>
    );
}
