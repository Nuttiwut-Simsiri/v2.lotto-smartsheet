"use client"
import { useMainStore } from "@/hooks/useMainStore";
import { useUndoStore } from "@/hooks/useUndoStore";
import React, { useRef, useState } from "react";
import { User, X, History, Trash2 } from "lucide-react";
import { Sheet, closeSheetOf } from "@/components/ui/Sheet";
import { Button, IconButton } from "@/components/ui/Button";
import { UndoBar } from "@/components/ui/UndoBar";
import { EntryOptions, EntryPad, type EntryField } from "@/components/entry/EntryFields";
import { useMediaQuery, WIDE } from "@/hooks/useMediaQuery";
import { amountText } from "@/components/entry/PendingList";

interface UserOrdersConfigProps {
    username: string;
    hColor: string;
    /** Visible text of the button that opens the sheet (default "แก้ไข"). */
    label?: React.ReactNode;
    className?: string;
}

/** A customer's orders: add more (straight into the round) or delete one, with undo. */
const UserOrdersConfig = ({ username, hColor, label, className }: UserOrdersConfigProps) => {
    const modalRef = useRef<HTMLDialogElement>(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState<EntryField>("number");
    const wide = useMediaQuery(WIDE);

    const editNewOrder = useMainStore((state) => state.editNewOrder)
    const clearPreviewOrder = useMainStore((state) => state.clearPreviewOrder)
    const summarize = useMainStore((state) => state.summarize)

    const onOpenModal = () => {
        clearPreviewOrder()
        // B9: new orders take this customer's colour; the number starts empty
        editNewOrder({ name: username, color: hColor, number: "" })
        setActive("number")
        setOpen(true)
        modalRef.current?.showModal()
    }

    const handleOK = () => {
        summarize()
        modalRef.current?.close()
    }

    return (
        <>
            {label ? (
                <Button className={className} onClick={() => onOpenModal()}>{label}</Button>
            ) : (
                <Button className="text-sm" onClick={() => onOpenModal()} aria-label={`แก้ไขรายการของ ${username}`}>
                    แก้ไข
                </Button>
            )}

            <Sheet
                ref={modalRef}
                title={`แก้ไขรายการของ ${username}`}
                size="xl"
                tall
                onClose={() => setOpen(false)}
                header={
                    <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-1.5 sm:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                                <User size={20} aria-hidden />
                            </span>
                            <div className="min-w-0">
                                <h2 className="text-lg font-bold leading-tight text-ink">แก้ไขรายการ</h2>
                                <p className="truncate text-sm text-ink-3">ลูกค้า: <span className="text-customer font-semibold" style={{ "--customer": hColor } as React.CSSProperties}>{username}</span></p>
                            </div>
                        </div>
                        <IconButton aria-label="ปิด" onClick={(e) => closeSheetOf(e.currentTarget)}>
                            <X size={22} />
                        </IconButton>
                    </div>
                }
                footer={
                    <div className="space-y-3">
                        {open && <UndoBar inline />}
                        {open && !wide && <PadForCustomer active={active} onActiveChange={setActive} />}
                        <Button variant="primary" className="w-full" onClick={() => handleOK()}>
                            เสร็จสิ้น
                        </Button>
                    </div>
                }
            >
                {open && <CustomerOrders username={username} pad={wide ? <PadForCustomer active={active} onActiveChange={setActive} /> : null} />}
            </Sheet>
        </>
    )
}

function PadForCustomer(props: { active: EntryField; onActiveChange: (f: EntryField) => void }) {
    const preview = useMainStore((state) => state.previewOrderForUser)
    const addOrder = useMainStore((state) => state.addOrderForUser)
    return <EntryPad preview={preview} onSubmit={addOrder} {...props} />
}

/** `pad` is shown in the form column on wide screens; on phones it is pinned in the footer. */
function CustomerOrders({ username, pad }: { username: string, pad: React.ReactNode }) {
    const orders = useMainStore((state) => state.orders)
    const removeOrder = useMainStore((state) => state.removeOrder)
    const restoreOrders = useMainStore((state) => state.restoreOrders)
    const showUndo = useUndoStore((s) => s.show)

    // A customer is identified by name (one name = one customer)
    const mine = orders.filter((el) => el.name === username)
    const total = mine.reduce((s, o) => s + o.top + o.tod + o.bot, 0)

    const remove = (id: string, number: string) => {
        const removed = removeOrder(id)
        if (removed) showUndo(`ลบเลข ${number} ของ ${username} แล้ว`, () => restoreOrders(removed))
    }

    return (
        <div className="grid grid-cols-1 gap-5 p-4 md:grid-cols-2 md:gap-8 md:p-6">
            <div className="space-y-2">
                <h3 className="text-sm font-semibold text-ink-2">เพิ่มรายการให้ลูกค้าคนนี้ (บันทึกทันที)</h3>
                <EntryOptions />
                {pad}
            </div>

            <section aria-labelledby="customer-orders-title" className="space-y-2">
                <h3 id="customer-orders-title" className="flex items-center gap-2 text-sm font-semibold text-ink-2">
                    <History size={16} aria-hidden /> รายการที่มีอยู่ {mine.length} รายการ · {total.toLocaleString()} บาท
                </h3>
                {mine.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-sm text-ink-3">ยังไม่มีรายการ</p>
                ) : (
                    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
                        {mine.map((el) => (
                            <li key={el.id} className="flex items-center gap-3 py-1 pl-3 pr-1">
                                <span className="w-12 font-mono text-lg font-bold text-accent">{el.number}</span>
                                <span className="min-w-0 flex-1 text-sm leading-snug text-ink-2">{amountText(el)}</span>
                                <button
                                    type="button"
                                    onClick={() => remove(el.id, el.number)}
                                    aria-label={`ลบเลข ${el.number}`}
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-danger/80 hover:bg-danger/10 hover:text-danger"
                                >
                                    <Trash2 size={18} aria-hidden />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    )
}

export default UserOrdersConfig;
