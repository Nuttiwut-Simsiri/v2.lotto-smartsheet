"use client"
import React, { memo, useId, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, History, Search, Smartphone, X } from 'lucide-react';
import { useMainStore } from '@/hooks/useMainStore';
import { useMounted } from '@/hooks/useMounted';
import { usePrizeByName } from '@/hooks/usePrizeTotal';
import { useDebtors } from '@/hooks/useDebtors';
import { customersWithTotals, matchesCustomer, type Customer, type Debtor } from '@/domain/customers';
import { EmptyState } from "@/components/ui/EmptyState";
import { cx } from "@/components/ui/cx";
import { EditOrderSheet } from "@/components/entry/EditOrderSheet";
import { CustomerSheet } from "./CustomerSheet";
import { DebtBadge, PaidBadge, PrizeBadge } from "./badges";

const COLS = "grid grid-cols-[3.5rem_1fr_1fr_1fr_1.25rem] items-center gap-2 sm:grid-cols-[5rem_1fr_1fr_1fr_1.25rem]";

/**
 * The round's customers (Milestone 5): search, one card per customer with
 * total, paid and prize badges, and the numbers underneath (tap one to edit,
 * as in Milestone 4). Tap the customer's name for their page.
 * Replaces the name list + filter and the separate order list.
 */
export function CustomerList() {
    const orders = useMainStore((state) => state.orders)
    const paidCustomers = useMainStore((state) => state.paidCustomers)
    const prizeByName = usePrizeByName()
    const debtors = useDebtors()
    const mounted = useMounted()

    const [query, setQuery] = useState("");
    const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
    const [editing, setEditing] = useState<string | null>(null);
    const [selected, setSelected] = useState<string | null>(null);

    const customers = useMemo(
        () => (mounted ? customersWithTotals(orders, paidCustomers, prizeByName) : []),
        [mounted, orders, paidCustomers, prizeByName],
    );
    const shown = customers.filter((c) => matchesCustomer(c.name, query));
    const allCollapsed = shown.length > 0 && shown.every((c) => collapsed.has(c.name));
    // Customers who owe for an earlier round but have bought nothing this round
    const owingOnly = mounted
        ? [...debtors.values()].filter((d) => !customers.some((c) => c.name === d.name) && matchesCustomer(d.name, query))
        : [];

    const toggle = (name: string) => {
        const next = new Set(collapsed);
        if (next.has(name)) next.delete(name); else next.add(name);
        setCollapsed(next);
    };
    const toggleAll = () => setCollapsed(allCollapsed ? new Set() : new Set(shown.map((c) => c.name)));

    return (
        <section aria-labelledby="customers-title" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
                <h2 id="customers-title" className="text-xl font-display font-semibold text-ink">
                    ลูกค้า{" "}
                    <span className="ml-1 text-base font-normal text-ink-3">
                        {mounted ? `${customers.length} คน · ${orders.length} รายการ` : ""}
                    </span>
                </h2>
                {shown.length > 0 && (
                    <button type="button" onClick={toggleAll} className="min-h-11 rounded-xl px-2 text-sm font-medium text-accent hover:bg-surface-2">
                        {allCollapsed ? "แสดงเลขทั้งหมด" : "ย่อทั้งหมด"}
                    </button>
                )}
            </div>

            <SearchBox value={query} onChange={setQuery} />

            {/* Nothing until the stored data has loaded: an empty state shown
                before that would wrongly say there are no orders. */}
            {!mounted ? null : customers.length === 0 ? (
                <div className="glass-card">
                    <EmptyState icon={Smartphone} title="ยังไม่มีรายการในงวดนี้">
                        กด &quot;เพิ่ม&quot; ด้านบนเพื่อบันทึกรายการแรก
                    </EmptyState>
                </div>
            ) : shown.length === 0 && owingOnly.length === 0 ? (
                <div className="glass-card">
                    <EmptyState icon={Search} title={`ไม่พบลูกค้าที่ชื่อมี “${query.trim()}”`}>
                        ลองพิมพ์ชื่อให้สั้นลง หรือล้างช่องค้นหา
                    </EmptyState>
                </div>
            ) : (
                <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
                    {shown.map((c) => (
                        <CustomerCard
                            key={c.name}
                            customer={c}
                            debt={debtors.get(c.name)?.total ?? 0}
                            expanded={!collapsed.has(c.name)}
                            onToggle={() => toggle(c.name)}
                            onOpen={() => setSelected(c.name)}
                            onEditOrder={setEditing}
                        />
                    ))}
                </div>
            )}

            {owingOnly.length > 0 && <OwingFromEarlier debtors={owingOnly} onOpen={setSelected} />}

            <EditOrderSheet orderId={editing} onDone={() => setEditing(null)} />
            <CustomerSheet name={selected} onRenamed={setSelected} onDone={() => setSelected(null)} />
        </section>
    );
}

function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
    return (
        <div className="relative">
            <Search size={18} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Escape") onChange(""); }}
                placeholder="ค้นหาลูกค้า"
                aria-label="ค้นหาลูกค้า"
                enterKeyHint="search"
                autoComplete="off"
                className="min-h-12 w-full rounded-xl border border-line bg-surface px-11 text-base text-ink outline-none placeholder:text-ink-4 focus:border-accent focus:ring-1 focus:ring-accent [&::-webkit-search-cancel-button]:hidden"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    aria-label="ล้างคำค้นหา"
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink"
                >
                    <X size={18} aria-hidden />
                </button>
            )}
        </div>
    );
}

/** Customers who owe for an earlier round but have no orders this round (2026-12-17). */
function OwingFromEarlier({ debtors, onOpen }: { debtors: Debtor[]; onOpen: (name: string) => void }) {
    const total = debtors.reduce((s, d) => s + d.total, 0);
    return (
        <section aria-labelledby="owing-title" className="glass-card overflow-hidden">
            <header className="flex items-center gap-2 border-b border-line bg-danger/5 px-4 py-3">
                <History size={18} aria-hidden className="text-danger" />
                <h3 id="owing-title" className="min-w-0 flex-1 font-semibold text-ink">ค้างจากงวดก่อน</h3>
                <span className="shrink-0 text-sm font-semibold text-danger">{debtors.length} คน · {total.toLocaleString()} บาท</span>
            </header>
            <ul className="divide-y divide-line">
                {debtors.map((d) => (
                    <li key={d.name} style={{ "--customer": d.color } as React.CSSProperties}>
                        <button type="button" onClick={() => onOpen(d.name)} className="flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2/60">
                            <span aria-hidden className="h-3 w-3 shrink-0 rounded-full bg-customer" />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-bold text-customer">{d.name}</span>
                                <span className="block text-sm text-ink-3">ค้าง {d.rounds.length} งวด · งวดนี้ยังไม่ได้ซื้อ</span>
                            </span>
                            <span className="shrink-0 font-bold text-danger">{d.total.toLocaleString()} บาท</span>
                            <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-3" />
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}

interface CustomerCardProps {
    customer: Customer;
    /** Still owed from earlier rounds (0 if nothing). */
    debt: number;
    expanded: boolean;
    onToggle: () => void;
    onOpen: () => void;
    onEditOrder: (id: string) => void;
}

function CustomerCard({ customer: c, debt, expanded, onToggle, onOpen, onEditOrder }: CustomerCardProps) {
    const listId = useId();
    return (
        <section aria-label={`ลูกค้า ${c.name}`} className="glass-card offscreen-skip overflow-hidden" style={{ "--customer": c.color } as React.CSSProperties}>
            <header className={cx("customer-head flex items-stretch bg-surface-2/50", expanded && "border-b border-line")}>
                <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 flex-col gap-1 px-4 py-2.5 text-left hover:bg-surface-2/60">
                    <span className="sr-only">ดูข้อมูลลูกค้า</span>
                    <span className="flex w-full items-center gap-2">
                        <span aria-hidden className="h-3 w-3 shrink-0 rounded-full bg-customer" />
                        <span className="min-w-0 flex-1 truncate font-bold text-customer">{c.name}</span>
                        <span className="shrink-0 font-bold text-ink">{c.total.toLocaleString()} บาท</span>
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-5 text-sm text-ink-3">
                        <span>{c.orders.length} เลข</span>
                        <PaidBadge paid={c.isPaid} />
                        {c.prize > 0 && <PrizeBadge amount={c.prize} />}
                        {debt > 0 && <DebtBadge amount={debt} />}
                    </span>
                </button>
                <button
                    type="button"
                    onClick={onToggle}
                    aria-expanded={expanded}
                    aria-controls={listId}
                    aria-label={expanded ? `ซ่อนเลขของ ${c.name}` : `แสดงเลขของ ${c.name}`}
                    className="flex w-12 shrink-0 items-center justify-center border-l border-line/60 text-ink-3 hover:bg-surface-2/60 hover:text-ink"
                >
                    <ChevronDown size={20} aria-hidden className={cx("transition-transform", !expanded && "-rotate-90")} />
                </button>
            </header>
            <div id={listId} hidden={!expanded}>
                <div className={`${COLS} px-4 pt-2 text-xs font-semibold text-ink-3`} aria-hidden>
                    <span>เลข</span><span className="text-right">บน</span><span className="text-right">โต๊ด</span><span className="text-right">ล่าง</span><span />
                </div>
                <ul>
                    {c.orders.map((o) => (
                        <OrderRow key={o.id} id={o.id} name={o.name} number={o.number} top={o.top} tod={o.tod} bot={o.bot} onEdit={onEditOrder} />
                    ))}
                </ul>
            </div>
        </section>
    );
}

interface OrderRowProps {
    id: string;
    name: string;
    number: string;
    top: number;
    tod: number;
    bot: number;
    onEdit: (id: string) => void;
}

/**
 * One number of a customer. Takes plain values so it re-renders only when
 * this row changes (Milestone 7): saving one order used to rebuild every row.
 */
const OrderRow = memo(function OrderRow({ id, name, number, top, tod, bot, onEdit }: OrderRowProps) {
    return (
        <li>
            <button
                type="button"
                onClick={() => onEdit(id)}
                aria-label={`แก้ไขเลข ${number} ของ ${name}`}
                className={`${COLS} min-h-12 w-full px-4 text-left hover:bg-surface-2 focus-visible:bg-surface-2`}
            >
                <span className="font-mono text-lg font-bold text-accent">{number}</span>
                <Amount value={top} />
                <Amount value={tod} />
                <Amount value={bot} />
                <ChevronRight size={18} className="text-ink-4" aria-hidden />
            </button>
        </li>
    );
});

function Amount({ value }: { value: number }) {
    return <span className={`text-right font-mono ${value > 0 ? "text-ink" : "text-ink-4"}`}>{value > 0 ? value.toLocaleString() : "-"}</span>;
}
