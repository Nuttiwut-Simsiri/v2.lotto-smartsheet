"use client"
import { useEffect, useRef, useState } from "react";
import { Trash2, Check } from "lucide-react";
import { useMainStore } from "@/hooks/useMainStore";
import { useUndoStore } from "@/hooks/useUndoStore";
import { AMOUNTS_ERROR_TEXT, pressPriceKey, validateAmounts, type Amounts, type PadKey } from "@/domain/entry";
import type { Order } from "@/types/order";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { cx } from "@/components/ui/cx";
import { NumberPad } from "./NumberPad";

type Slot = keyof Amounts;
const SLOTS: { key: Slot; label: string }[] = [
    { key: "top", label: "บน" },
    { key: "tod", label: "โต๊ด" },
    { key: "bot", label: "ล่าง" },
];

/**
 * Edit the amounts of one order in place, or delete it. Both can be undone
 * from the bar that appears afterwards (Milestone 4).
 */
export function EditOrderSheet({ orderId, onDone }: { orderId: string | null; onDone: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    const order = useMainStore((s) => (orderId ? s.orders.find((o) => o.id === orderId) : undefined));

    useEffect(() => {
        const dialog = ref.current;
        if (orderId && dialog && !dialog.open) dialog.showModal();
    }, [orderId]);

    const close = () => ref.current?.close();

    return (
        <Sheet ref={ref} title={order ? `แก้ไขเลข ${order.number} ของ ${order.name}` : "แก้ไขรายการ"} size="sm" onClose={onDone}>
            {orderId && (order ? <EditBody key={orderId} order={order} onFinished={close} /> : (
                <div className="space-y-4 p-5">
                    <p className="text-ink-2">รายการนี้ไม่มีแล้ว (อาจถูกลบจากอีกเครื่อง)</p>
                    <Button className="w-full" onClick={close}>ปิด</Button>
                </div>
            ))}
        </Sheet>
    );
}

function EditBody({ order, onFinished }: { order: Order; onFinished: () => void }) {
    const updateOrderAmounts = useMainStore((s) => s.updateOrderAmounts);
    const removeOrder = useMainStore((s) => s.removeOrder);
    const restoreOrders = useMainStore((s) => s.restoreOrders);
    const showUndo = useUndoStore((s) => s.show);

    const original: Amounts = { top: order.top, tod: order.tod, bot: order.bot };
    const [amounts, setAmounts] = useState<Amounts>(original);
    const [active, setActive] = useState<Slot>(order.top > 0 || order.number.length === 2 ? "top" : "tod");

    // 2-digit numbers have no โต๊ด; an old row that has one may keep or lower it
    const slots = SLOTS.filter((s) => s.key !== "tod" || order.number.length === 3 || order.tod > 0);
    const error = validateAmounts(order.number, amounts, original);
    const changed = SLOTS.some(({ key }) => amounts[key] !== original[key]);
    const who = `เลข ${order.number} ของ ${order.name}`;

    const onKey = (key: PadKey) => setAmounts((a) => ({ ...a, [active]: pressPriceKey(a[active], key) }));

    const save = () => {
        if (!changed) return onFinished();
        if (error) return;
        if (updateOrderAmounts(order.id, amounts)) {
            const id = order.id;
            showUndo(`แก้ไข${who}แล้ว`, () => updateOrderAmounts(id, original, true));
            onFinished();
        }
    };

    const remove = () => {
        const removed = removeOrder(order.id);
        if (removed) showUndo(`ลบ${who}แล้ว`, () => restoreOrders(removed));
        onFinished();
    };

    return (
        <div className="space-y-4 p-4 sm:p-5">
            <div className="flex items-baseline gap-3">
                <span className="font-mono text-4xl font-bold text-accent">{order.number}</span>
                <span className="truncate text-lg font-semibold text-customer" style={{ "--customer": order.color } as React.CSSProperties}>{order.name}</span>
            </div>

            <div className={cx("grid gap-2", slots.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
                {slots.map(({ key, label }) => (
                    <div key={key} className="space-y-1">
                        <label htmlFor={`edit-${key}`} className="text-sm font-semibold text-ink-2">{label}</label>
                        <input
                            id={`edit-${key}`}
                            inputMode="none"
                            autoComplete="off"
                            placeholder="0"
                            value={amounts[key] > 0 ? String(amounts[key]) : ""}
                            onFocus={() => setActive(key)}
                            onClick={() => setActive(key)}
                            onChange={(e) => setAmounts((a) => ({ ...a, [key]: Number(e.target.value.replace(/\D/g, "").slice(0, 6)) || 0 }))}
                            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }}
                            className={cx(
                                "w-full rounded-2xl border-2 bg-surface-2 px-2 py-2 text-center font-mono text-2xl font-bold text-ink outline-none placeholder:text-ink-4",
                                active === key ? "border-accent" : "border-line",
                            )}
                        />
                    </div>
                ))}
            </div>

            <p className="min-h-5 text-sm" aria-live="polite">
                {error && changed ? <span role="alert" className="font-medium text-danger">{AMOUNTS_ERROR_TEXT[error]}</span>
                    : <span className="text-ink-3">รวม {(amounts.top + amounts.tod + amounts.bot).toLocaleString()} บาท</span>}
            </p>

            <NumberPad onKey={onKey} />

            <div className="flex gap-3 pt-1">
                <Button variant="danger-soft" onClick={remove}>
                    <Trash2 size={18} aria-hidden /> ลบ
                </Button>
                <Button variant="primary" className="flex-1 disabled:opacity-40" onClick={save} disabled={changed && !!error}>
                    <Check size={18} aria-hidden /> บันทึก
                </Button>
            </div>
        </div>
    );
}
