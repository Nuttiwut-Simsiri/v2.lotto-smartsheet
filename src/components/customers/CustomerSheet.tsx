"use client"
import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { CalendarCheck, Check, FileText, History, Plus, Trash2, X } from "lucide-react";
import { Sheet, closeSheetOf } from "@/components/ui/Sheet";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cx } from "@/components/ui/cx";
import UserOrdersConfig from "@/components/payment/UserOrdersConfig";
import { useMainStore } from "@/hooks/useMainStore";
import { setPastRoundsPaid, useRoundStore } from "@/hooks/useRoundStore";
import { useDebtors } from "@/hooks/useDebtors";
import { useUndoStore } from "@/hooks/useUndoStore";
import { usePrizeByName } from "@/hooks/usePrizeTotal";
import { customerHistory, type CustomerRound } from "@/domain/customers";
import { orderTotals } from "@/domain/totals";
import { PaidBadge } from "./badges";
import { usePaidPrompt } from "./usePaidPrompt";

// The bill (QR code, image export) loads only when a customer page opens.
const CustomerBillButton = dynamic(() => import("./CustomerBillButton"), {
    ssr: false,
    loading: () => (
        <Button disabled>
            <FileText size={18} aria-hidden /> ดูบิล
        </Button>
    ),
});

const baht = (n: number) => n.toLocaleString();
const thaiDate = (ms?: number) =>
    ms ? new Date(ms).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }) : "-";

interface CustomerSheetProps {
    /** Customer to show; null keeps the sheet closed. */
    name: string | null;
    /** Called with the new name after a rename, so the sheet follows the customer. */
    onRenamed: (name: string) => void;
    onDone: () => void;
}

/** One customer's page (Milestone 5). */
export function CustomerSheet({ name, onRenamed, onDone }: CustomerSheetProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const orderColor = useMainStore((s) => (name ? s.orders.find((o) => o.name === name)?.color : undefined));
    const debtColor = useDebtors().get(name ?? "")?.color;
    const color = orderColor ?? debtColor;

    useEffect(() => {
        if (name && !ref.current?.open) ref.current?.showModal();
    }, [name]);

    return (
        <Sheet
            ref={ref}
            title={`ลูกค้า ${name ?? ""}`}
            size="md"
            onClose={onDone}
            header={
                <div className="flex items-center gap-3 border-b border-line px-5 py-2 sm:px-6" style={{ "--customer": color } as React.CSSProperties}>
                    <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full bg-customer" />
                    <h2 className="min-w-0 flex-1 truncate text-lg font-bold text-customer">{name}</h2>
                    <IconButton aria-label="ปิด" onClick={(e) => closeSheetOf(e.currentTarget)}>
                        <X size={22} />
                    </IconButton>
                </div>
            }
        >
            {name && (
                <CustomerBody
                    key={name}
                    name={name}
                    onRenamed={onRenamed}
                    onDeleted={() => ref.current?.close()}
                />
            )}
        </Sheet>
    );
}

function CustomerBody({ name, onRenamed, onDeleted }: { name: string; onRenamed: (name: string) => void; onDeleted: () => void }) {
    const orders = useMainStore((s) => s.orders);
    const paidCustomers = useMainStore((s) => s.paidCustomers);
    const setCustomerPaid = useMainStore((s) => s.setCustomerPaid);
    const removeCustomerOrders = useMainStore((s) => s.removeCustomerOrders);
    const restoreOrders = useMainStore((s) => s.restoreOrders);
    const history = useRoundStore((s) => s.history);
    const showUndo = useUndoStore((s) => s.show);
    const prize = usePrizeByName().get(name) ?? 0;
    const confirmRef = useRef<HTMLDialogElement>(null);
    const { askPaid, paidPrompt } = usePaidPrompt();

    const mine = useMemo(() => orders.filter((o) => o.name === name), [orders, name]);
    const t = useMemo(() => orderTotals(mine), [mine]);
    const past = useMemo(() => customerHistory(history, name), [history, name]);
    const isPaid = paidCustomers.includes(name);
    const color = mine[0]?.color ?? "";

    const owed = past.reduce((s, r) => s + (r.isPaid ? 0 : r.sum), 0);

    if (mine.length === 0) {
        // A customer who only owes for an earlier round (2026-12-17): their past rounds can still be ticked paid.
        return (
            <div className="space-y-6 px-5 py-4 sm:px-6">
                <p className="rounded-2xl border border-dashed border-line px-4 py-4 text-center text-ink-3">ลูกค้าคนนี้ไม่มีรายการในงวดนี้</p>
                {owed > 0 && <OwedNote amount={owed} />}
                {past.length > 0 && <PastRounds name={name} past={past} />}
            </div>
        );
    }

    const deleteAll = () => {
        const removed = removeCustomerOrders(name);
        if (!removed) return;
        onDeleted();
        showUndo(`ลบรายการทั้งหมดของ ${name} แล้ว`, () => restoreOrders(removed));
    };

    return (
        <div className="space-y-6 px-5 py-4 sm:px-6">
            {/* This round */}
            <section aria-label="งวดนี้" className="space-y-3">
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
                    <Stat label="ยอดซื้องวดนี้" value={`${baht(t.total)} บาท`} strong />
                    <Stat label="จำนวนเลข" value={`${t.entries} เลข`} />
                    <Stat label="บน / โต๊ด / ล่าง" value={`${baht(t.top)} / ${baht(t.tod)} / ${baht(t.bot)}`} />
                    <Stat label="ถูกรางวัล" value={prize > 0 ? `${baht(prize)} บาท` : "-"} tone={prize > 0 ? "text-info" : undefined} />
                </div>

                <button
                    type="button"
                    role="switch"
                    aria-checked={isPaid}
                    onClick={() => askPaid(name, !isPaid, () => setCustomerPaid(name, !isPaid))}
                    className="flex min-h-13 w-full items-center gap-3 rounded-2xl border border-line bg-surface-2 px-4 text-left hover:border-line-strong"
                >
                    <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">จ่ายเงินแล้ว</span>
                        <span className={cx("block text-sm", isPaid ? "text-success" : "text-warning")}>
                            {isPaid ? `รับเงิน ${baht(t.total)} บาทแล้ว` : `ยังไม่ได้จ่าย ${baht(t.total)} บาท`}
                        </span>
                    </span>
                    <span aria-hidden className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors", isPaid ? "bg-success-solid" : "bg-surface-3 border border-line-strong")}>
                        <span className={cx("absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all", isPaid ? "left-6" : "left-1")} />
                    </span>
                </button>

                {owed > 0 && <OwedNote amount={owed} />}

                <div className="grid grid-cols-2 gap-3">
                    <CustomerBillButton name={name} />
                    <UserOrdersConfig
                        username={name}
                        hColor={color}
                        label={<><Plus size={18} aria-hidden /> เพิ่ม/ลบเลข</>}
                    />
                </div>
            </section>

            <RenameForm name={name} onRenamed={onRenamed} />

            <PastRounds name={name} past={past} />

            {paidPrompt}

            {/* Delete */}
            <section className="border-t border-line pt-4">
                <Button variant="danger-soft" className="w-full" onClick={() => confirmRef.current?.showModal()}>
                    <Trash2 size={18} aria-hidden /> ลบรายการทั้งหมดของลูกค้านี้
                </Button>
            </section>

            <ConfirmDialog
                ref={confirmRef}
                title="ลบรายการทั้งหมดของลูกค้านี้?"
                confirmLabel="ลบทั้งหมด"
                tone="danger"
                onConfirm={deleteAll}
            >
                <p>
                    ลบ {t.entries} เลขของ <strong className="text-ink">{name}</strong> รวม {baht(t.total)} บาท ออกจากงวดนี้
                </p>
                <p className="text-sm">กด &quot;เลิกทำ&quot; ได้ภายใน 8 วินาทีหลังลบ งวดก่อนหน้าไม่ถูกแตะต้อง</p>
            </ConfirmDialog>

        </div>
    );
}

function RenameForm({ name, onRenamed }: { name: string; onRenamed: (name: string) => void }) {
    const updateCustomerName = useMainStore((s) => s.updateCustomerName);
    const orders = useMainStore((s) => s.orders);
    const [value, setValue] = useState(name);
    const next = value.trim();
    const changed = next !== "" && next !== name;
    const mergesInto = changed && orders.some((o) => o.name === next);

    const save = (e: React.FormEvent) => {
        e.preventDefault();
        if (!changed) return;
        updateCustomerName(name, next);
        onRenamed(next);
    };

    return (
        <form onSubmit={save} className="space-y-2">
            <label htmlFor="customer-rename" className="text-sm font-semibold text-ink-2">เปลี่ยนชื่อ</label>
            <div className="flex gap-2">
                <input
                    id="customer-rename"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    autoComplete="off"
                    enterKeyHint="done"
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface-2 px-4 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                />
                <Button type="submit" variant={changed ? "primary" : "secondary"} disabled={!changed}>
                    <Check size={18} aria-hidden /> {mergesInto ? "รวม" : "บันทึก"}
                </Button>
            </div>
            {mergesInto && (
                <p role="status" className="rounded-xl bg-warning/10 px-3 py-2 text-sm text-warning">
                    มีลูกค้าชื่อ &quot;{next}&quot; อยู่แล้ว: รายการทั้งสองชื่อจะรวมเป็นลูกค้าคนเดียวกัน
                </p>
            )}
        </form>
    );
}

function Stat({ label, value, strong = false, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
    return (
        <div className={cx("bg-surface-2 px-4 py-3", strong && "stat-hero")}>
            <div className="text-xs font-medium text-ink-3">{label}</div>
            <div className={cx(strong ? "text-xl font-bold" : "font-mono text-base font-semibold", tone ?? "text-ink")}>{value}</div>
        </div>
    );
}

/** Still owed from earlier rounds (2026-12-17). */
function OwedNote({ amount }: { amount: number }) {
    return (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            <History size={18} aria-hidden className="shrink-0" />
            <span>ค้างจากงวดก่อน {baht(amount)} บาท · ดูและติ๊กจ่ายได้ที่ &quot;งวดก่อนหน้า&quot; ด้านล่าง</span>
        </p>
    );
}

/**
 * The customer's closed rounds. Each paid mark can be switched, for an old
 * round paid later (owner's request 2026-12-17); before that history was
 * view-only.
 */
function PastRounds({ name, past }: { name: string; past: CustomerRound[] }) {
    return (
        <section aria-labelledby="customer-history-title" className="space-y-2">
            <h3 id="customer-history-title" className="flex items-center gap-2 text-sm font-semibold text-ink-2">
                <CalendarCheck size={16} aria-hidden /> งวดก่อนหน้า
                {past.length > 0 && <span className="font-normal text-ink-3">· แตะสถานะเพื่อเปลี่ยน</span>}
            </h3>
            {past.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line px-4 py-4 text-sm text-ink-3">ไม่มีรายการในงวดก่อนหน้าที่เก็บไว้</p>
            ) : (
                <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
                    {past.map((r) => (
                        <li key={r.roundId} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
                            <span className="min-w-0 flex-1">
                                <span className="block font-semibold text-ink">งวดปิด {thaiDate(r.closedAt)}</span>
                                <span className="block text-sm text-ink-3">
                                    {r.entries} เลข · {baht(r.sum)} บาท{r.prize > 0 ? ` · ถูก ${baht(r.prize)} บาท` : ""}
                                </span>
                            </span>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={r.isPaid}
                                aria-label={`จ่ายแล้ว งวดปิด ${thaiDate(r.closedAt)}`}
                                onClick={() => setPastRoundsPaid(name, [r.roundId], !r.isPaid)}
                                className="-my-1 flex min-h-11 items-center rounded-xl px-1 hover:bg-surface-2"
                            >
                                <PaidBadge paid={r.isPaid} />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
