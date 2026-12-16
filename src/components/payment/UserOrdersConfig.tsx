"use client"
import { useMainStore } from "@/hooks/useMainStore";
import useCustomStore from "@/hooks/useCustomStore";
import React, { useRef } from "react";
import { User, X, PlusCircle, History, Hash, Coins, Settings2, Trash2 } from "lucide-react";
import { ENTRY_ERROR_TEXT, validateNewOrder } from "@/domain/entry";
import { Sheet, closeSheetOf } from "@/components/ui/Sheet";
import { Button, IconButton } from "@/components/ui/Button";

const UserOrdersConfig = ({ username, hColor }: { username: string, hColor: string }) => {
    const modalRef = useRef<HTMLDialogElement>(null);
    const orders = useCustomStore(useMainStore, (state: any) => state.orders)
    const newOrders = useCustomStore(useMainStore, (state: any) => state.newOrders)
    const previewOrderForUser = useCustomStore(useMainStore, (state: any) => state.previewOrderForUser)

    const removeOrder = useMainStore((state) => state.removeOrder)
    const editNewOrder = useMainStore((state) => state.editNewOrder)
    const makePreviewOrderForUser = useMainStore((state) => state.makePreviewOrderForUser)
    const addOrder = useMainStore((state) => state.addOrderForUser)
    const summarize = useMainStore((state) => state.summarize)
    const clearPreviewOrder = useMainStore((state) => state.clearPreviewOrder)

    // A customer is identified by name (one name = one customer)
    const historyOrder = orders?.filter((el: any) => el.name === username)

    // Why the current entry cannot be added (null when it can)
    const entryError = newOrders ? validateNewOrder(newOrders) : "number"


    const onOpenModal = () => {
        makePreviewOrderForUser(newOrders?.setType || "บน", Date.now(), hColor)
        modalRef.current?.showModal()
        clearPreviewOrder()
        // B9: new orders take this customer's colour without tapping a type first
        editNewOrder({ name: username, color: hColor })
    }

    const numInputRef = useRef<HTMLInputElement>(null);

    const handleAddOrder = (ev: React.MouseEvent<HTMLElement> | React.KeyboardEvent) => {
        ev.preventDefault()
        if (entryError) return
        addOrder()
        setTimeout(() => numInputRef.current?.focus(), 10);
    }

    const handleRemoveOrder = (ev: React.MouseEvent<HTMLElement>, id: string) => {
        ev.preventDefault()
        removeOrder(id)
    }

    const handleOK = () => {
        summarize()
        modalRef.current?.close()
    }

    const setTypes = [
        "บน", "โต๊ด", "ล่าง", "บน+ล่าง", "บน+โต๊ด", "บน+ล่าง+โต๊ด",
        "ชุด (บน)", "ชุด (ล่าง)", "ชุด (โต๊ด)", "ชุด (บน+ล่าง)", "ชุด (บน+โต๊ด)", "ชุด (บน+ล่าง+โต๊ด)"
    ]

    return (
        <>
            <Button className="text-sm" onClick={() => onOpenModal()} aria-label={`แก้ไขรายการของ ${username}`}>
                แก้ไข
            </Button>

            <Sheet
                ref={modalRef}
                title={`แก้ไขรายการของ ${username}`}
                size="xl"
                header={
                    <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2 sm:px-6">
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
                    <Button variant="primary" size="lg" className="w-full" onClick={() => handleOK()}>
                        เสร็จสิ้น
                    </Button>
                }
            >
                    <div className="p-4 sm:p-6">
                        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-12">
                            {/* Form Section */}
                            <div className="space-y-8">
                                <div className="flex items-center gap-2 text-ink-2 text-xs font-bold bg-surface/50 w-fit px-3 py-1.5 rounded-lg border border-line/50">
                                    <PlusCircle size={14} className="text-success" /> เพิ่มรายการใหม่
                                </div>

                                <div className="grid grid-cols-2 gap-5">
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-ink-3 ml-1 flex items-center gap-2">
                                            <Hash size={14} className="text-accent/50" /> ตัวเลข
                                        </label>
                                        <input
                                            ref={numInputRef}
                                            type="text"
                                            inputMode="numeric"
                                            placeholder="00"
                                            className="w-full bg-surface/50 border border-line/50 rounded-2xl px-5 py-4 text-ink font-mono font-bold text-2xl focus:border-accent focus:ring-4 focus:ring-accent/10 outline-none transition-all placeholder-ink-4 text-center"
                                            minLength={2}
                                            maxLength={3}
                                            value={newOrders?.number || ""}
                                            onChange={(ev) => editNewOrder({ number: ev.target.value })}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleAddOrder(e);
                                            }}
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-ink-3 ml-1 flex items-center gap-2">
                                            <Coins size={14} className="text-accent/50" /> จำนวนเงิน
                                        </label>
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            placeholder="0"
                                            className="w-full bg-surface/50 border border-line/50 rounded-2xl px-5 py-4 text-ink font-mono font-bold text-2xl focus:border-accent focus:ring-4 focus:ring-accent/10 outline-none transition-all placeholder-ink-4 text-center"
                                            value={newOrders?.price || ""}
                                            step={5}
                                            min={0}
                                            onChange={(ev) => editNewOrder({ price: parseInt(ev.target.value) || 0 })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className="text-xs font-bold text-ink-3 ml-1 flex items-center gap-2">
                                        <Settings2 size={14} className="text-accent/50" /> ประเภทเลขชุด
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {setTypes.map(type => {
                                            const isSelected = newOrders?.setType === type;
                                            return (
                                                <button
                                                    key={type}
                                                    onClick={() => editNewOrder({ setType: type, color: hColor })}
                                                    className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 border ${isSelected
 ? "bg-accent-solid border-accent text-on-solid "
 : "bg-surface border-line text-ink-2 hover:border-line-strong hover:text-ink"
 }`}
                                                >
                                                    {type}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>

                                {entryError && newOrders?.number ? (
                                    <p role="alert" className="text-sm font-medium text-danger text-center">{ENTRY_ERROR_TEXT[entryError]}</p>
                                ) : null}
                                <button
                                    className="w-full py-4 bg-success-solid hover:brightness-110 active:scale-[0.98] text-on-solid rounded-2xl transition-all font-bold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                    onClick={(ev) => handleAddOrder(ev)}
                                    disabled={!!entryError}
                                >
                                    <PlusCircle size={18} />
                                    <span>เพิ่มเข้าตารางสั่งซื้อ</span>
                                </button>
                            </div>

                            {/* History Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 text-ink-2 text-xs font-bold bg-surface/50 w-fit px-3 py-1.5 rounded-lg border border-line/50">
                                    <History size={14} className="text-accent" /> รายการสั่งซื้อที่มีอยู่
                                </div>

                                <div className="bg-surface/30 rounded-3xl border border-line overflow-hidden flex flex-col h-full min-h-[400px]">
                                    <div className="grid grid-cols-[1fr_0.8fr_0.8fr_0.8fr_0.8fr_48px] bg-surface/50 p-4 border-b border-line/50">
                                        {["เลข", "บน", "โต๊ด", "ล่าง", "รวม", ""].map(h => (
                                            <div key={h} className="text-xs sm:text-xs font-bold text-ink-3 text-center">{h}</div>
                                        ))}
                                    </div>
                                    <div className="divide-y divide-line/50 overflow-y-auto max-h-[450px] custom-scrollbar">
                                        {/* New Preview Section (At the top) */}
                                        {previewOrderForUser && previewOrderForUser.length > 0 && (
                                            <div className="bg-success/10 border-b border-success/20 sticky top-0 z-10 backdrop-blur-md">
                                                <div className="text-xs font-bold text-success px-4 py-2 bg-success/5 flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 bg-success-solid rounded-full animate-ping" />
                                                    กำลังจะเพิ่มใหม่
                                                </div>
                                                {previewOrderForUser.map((el: any) => (
                                                    <div key={el.id} className="grid grid-cols-[1fr_0.8fr_0.8fr_0.8fr_0.8fr_48px] p-4 text-center items-center italic bg-success/5">
                                                        <div className="font-mono text-success font-bold text-lg">{el.number}</div>
                                                        <div className="text-xs text-success/80">{el.top || 0}</div>
                                                        <div className="text-xs text-success/80">{el.tod || 0}</div>
                                                        <div className="text-xs text-success/80">{el.bot || 0}</div>
                                                        <div className="text-xs font-bold text-success">{el.sum || 0}</div>
                                                        <div className="flex justify-center">
                                                            <div className="w-1.5 h-1.5 bg-success/50 rounded-full" />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* History list */}
                                        {historyOrder?.map((el: any) => (
                                            <div key={el.id} className="grid grid-cols-[1fr_0.8fr_0.8fr_0.8fr_0.8fr_48px] p-4 text-center items-center hover:bg-surface-2 transition-colors">
                                                <div className="font-mono text-accent font-bold text-base">{el.number}</div>
                                                <div className="text-xs text-ink-3">{el.top || 0}</div>
                                                <div className="text-xs text-ink-3">{el.tod || 0}</div>
                                                <div className="text-xs text-ink-3">{el.bot || 0}</div>
                                                <div className="text-xs font-bold text-ink">{el.sum || 0}</div>
                                                <button
                                                    onClick={(ev) => handleRemoveOrder(ev, el.id)}
                                                    aria-label={`ลบเลข ${el.number}`}
                                                    className="text-danger/60 hover:text-danger h-11 w-11 flex items-center justify-center hover:bg-danger/10 rounded-lg transition-all mx-auto"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ))}

                                        {(!historyOrder || historyOrder.length === 0) && (!previewOrderForUser || previewOrderForUser.length === 0) && (
                                            <div className="flex flex-col items-center justify-center py-24 text-ink-4 gap-3">
                                                <History size={48} className="opacity-20" />
                                                <p className="text-sm font-medium italic">ไม่มีรายการสั่งซื้อ</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

            </Sheet>
        </>
    )
}

export default UserOrdersConfig;