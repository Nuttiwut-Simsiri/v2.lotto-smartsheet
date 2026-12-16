"use client"
import { useMainStore } from "@/hooks/useMainStore";
import useCustomStore from "@/hooks/useCustomStore";
import React, { useRef } from "react";
import { PlusCircle, X, User, Hash, Coins, Settings2, Eye, RefreshCcw, Check } from "lucide-react";
import { stringToColor } from "@/utils/colors";
import { useShallow } from 'zustand/react/shallow';
import { ENTRY_ERROR_TEXT, validateNewOrder } from "@/domain/entry";
import { Sheet, closeSheetOf } from "@/components/ui/Sheet";
import { Button, IconButton } from "@/components/ui/Button";

const AddSetNumbers = () => {
    const modalRef = useRef<HTMLDialogElement>(null);
    const newOrders = useCustomStore(useMainStore, useShallow((state: any) => state.newOrders))
    const previewOrder = useCustomStore(useMainStore, useShallow((state: any) => state.previewOrder))
    const stagedOrders = useCustomStore(useMainStore, useShallow((state: any) => state.stagedOrders))

    const editNewOrder = useMainStore((state) => state.editNewOrder)
    const makePreviewOrder = useMainStore((state) => state.makePreviewOrder)
    const refreshColor = useMainStore((state) => state.refreshColor)

    const stageCurrentOrder = useMainStore((state) => state.stageCurrentOrder)
    const removeStagedOrder = useMainStore((state) => state.removeStagedOrder)
    const clearStagedOrders = useMainStore((state) => state.clearStagedOrders)
    const commitStagedOrders = useMainStore((state) => state.commitStagedOrders)

    const onOpenModal = () => {
        const tm = Date.now();
        // Clear both name and number for a fresh start
        const initialName = "";
        const initialColor = stringToColor("Guest", tm); // Default color reference
        editNewOrder({ name: initialName, color: initialColor, tm, number: "" });
        makePreviewOrder(newOrders?.setType || "บน", tm, initialColor)
        modalRef.current?.showModal()
    }

    const numInputRef = useRef<HTMLInputElement>(null);

    // Why the current entry cannot be added (null when it can)
    const entryError = newOrders ? validateNewOrder(newOrders) : "number";

    const handleAddToList = () => {
        if (entryError) return;
        stageCurrentOrder();
        // Focus back to input for faster entry
        setTimeout(() => numInputRef.current?.focus(), 10);
    }

    const handleCommit = () => {
        commitStagedOrders();
        modalRef.current?.close();
    }

    const setTypes = [
        "บน", "โต๊ด", "ล่าง", "บน+ล่าง", "บน+โต๊ด", "บน+ล่าง+โต๊ด",
        "ชุด (บน)", "ชุด (ล่าง)", "ชุด (โต๊ด)", "ชุด (บน+ล่าง)", "ชุด (บน+โต๊ด)", "ชุด (บน+ล่าง+โต๊ด)"
    ]

    return (
        <>
            <Button variant="primary" className="flex-1 sm:flex-none sm:px-6" onClick={() => onOpenModal()}>
                <PlusCircle size={20} aria-hidden />
                <span>เพิ่ม</span>
            </Button>

            <Sheet
                ref={modalRef}
                title="เพิ่มรายการสั่งซื้อ"
                size="xl"
                header={
                    <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2 sm:px-6">
                        <h2 className="flex min-w-0 items-center gap-2 whitespace-nowrap text-base font-bold text-ink sm:text-lg">
                            <PlusCircle className="shrink-0 text-accent" size={20} aria-hidden /> เพิ่มรายการสั่งซื้อ
                        </h2>
                        <div className="flex shrink-0 items-center gap-1">
                            <Button
                                variant="ghost"
                                className="whitespace-nowrap text-sm hover:text-danger"
                                aria-label="ล้างรายการชั่วคราว"
                                onClick={() => clearStagedOrders()}
                            >
                                <span className="sm:hidden">ล้างรายการ</span>
                                <span className="hidden sm:inline">ล้างรายการชั่วคราว</span>
                            </Button>
                            <IconButton aria-label="ปิด" onClick={(e) => closeSheetOf(e.currentTarget)}>
                                <X size={22} />
                            </IconButton>
                        </div>
                    </div>
                }
                footer={
                    <div className="flex gap-3">
                        <Button className="flex-1" onClick={(e) => closeSheetOf(e.currentTarget)}>ยกเลิก</Button>
                        <Button variant="primary" className="flex-[2]" onClick={handleCommit} disabled={!stagedOrders?.length}>
                            <Check size={20} aria-hidden />
                            <span>บันทึกทั้งหมด ({stagedOrders?.length ?? 0})</span>
                        </Button>
                    </div>
                }
            >
                    <div className="p-4 sm:p-6">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                            {/* Left Side: Input Form */}
                            <div className="space-y-8">
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label htmlFor="entry-name" className="text-xs font-bold text-ink-3 ml-1 flex items-center gap-2">
                                            <User size={14} className="text-accent/50" /> ชื่อลูกค้า
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => refreshColor()}
                                            className="flex items-center gap-1.5 text-xs font-bold text-ink-3 hover:text-accent transition-colors bg-surface px-2 py-1 rounded-lg border border-line"
                                        >
                                            <RefreshCcw size={10} /> สลับสี
                                        </button>
                                    </div>
                                    <div className="relative group/name">
                                        <input
                                            id="entry-name"
                                            type="text"
                                            autoComplete="off"
                                            placeholder="ระบุชื่อลูกค้า..."
                                            className="w-full bg-surface/50 border border-line/50 rounded-2xl px-5 py-4 pl-14 text-ink focus:border-accent focus:ring-4 focus:ring-accent/10 outline-none transition-all placeholder-ink-4 text-lg"
                                            value={newOrders?.name || ""}
                                            onChange={(ev) => editNewOrder({ name: ev.target.value })}
                                        />
                                        <div
                                            className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full shadow-black/20 border border-line transition-transform group-hover/name:scale-110"
                                            style={{ backgroundColor: newOrders?.color }}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-5">
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-ink-3 ml-1 flex items-center gap-2">
                                            <Hash size={14} className="text-accent/50" /> ตัวเลขที่ต้องการ
                                        </label>
                                        <input
                                            ref={numInputRef}
                                            aria-label="ตัวเลขที่ต้องการ"
                                            type="text"
                                            inputMode="numeric"
                                            placeholder="00"
                                            className="w-full bg-surface/50 border border-line/50 rounded-2xl px-5 py-4 text-ink font-mono font-bold text-3xl focus:border-success focus:ring-4 focus:ring-success/10 outline-none transition-all placeholder-ink-4 text-center"
                                            minLength={2}
                                            maxLength={3}
                                            value={newOrders?.number || ""}
                                            onChange={(ev) => editNewOrder({ number: ev.target.value })}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleAddToList();
                                            }}
                                        />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-xs font-bold text-ink-3 ml-1 flex items-center gap-2">
                                            <Coins size={14} className="text-accent/50" /> จำนวนเงิน (บาท)
                                        </label>
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            aria-label="จำนวนเงิน (บาท)"
                                            placeholder="0"
                                            className="w-full bg-surface/50 border border-line/50 rounded-2xl px-5 py-4 text-ink font-mono font-bold text-3xl focus:border-accent focus:ring-4 focus:ring-accent/10 outline-none transition-all placeholder-ink-4 text-center"
                                            value={newOrders?.price || ""}
                                            step={5}
                                            min={0}
                                            onChange={(ev) => editNewOrder({ price: parseInt(ev.target.value) || 0 })}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className="text-xs font-bold text-ink-3 ml-1 flex items-center gap-2">
                                        <Settings2 size={14} className="text-accent/50" /> เลือกรูปแบบ
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {setTypes.map(type => {
                                            const isSelected = newOrders?.setType === type;
                                            return (
                                                <button
                                                    key={type}
                                                    onClick={() => editNewOrder({ setType: type })}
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
                                    className="w-full py-5 bg-success-solid hover:brightness-110 active:scale-[0.98] text-on-solid rounded-2xl transition-all font-bold text-xl flex items-center justify-center gap-3 group disabled:opacity-50 disabled:cursor-not-allowed"
                                    onClick={handleAddToList}
                                    disabled={!!entryError}
                                >
                                    <span>เพิ่มลงรายการชุดนี้</span>
                                    <PlusCircle size={22} className="group-hover:rotate-90 transition-transform" />
                                </button>
                            </div>

                            {/* Right Side: Staged Items & Preview */}
                            <div className="space-y-6 flex flex-col h-full overflow-hidden">
                                <div className="flex-1 flex flex-col gap-4 min-h-[400px]">
                                    <label className="text-xs font-bold text-ink-3 ml-1 flex items-center gap-2">
                                        <Eye size={14} className="text-accent/50" /> รายการที่กำลังจะเพิ่ม ({stagedOrders?.length + previewOrder?.length})
                                    </label>

                                    <div className="bg-surface/30 rounded-3xl border border-line overflow-hidden flex flex-col flex-1">
                                        <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1.5fr] bg-surface/50 p-4 border-b border-line/50">
                                            {["ชื่อ", "เลข", "บน", "โต๊ด", "ล่าง", "จัดการ"].map((h, i) => (
                                                <div key={h} className={`text-xs sm:text-xs font-bold text-ink-3 ${i === 5 ? 'text-right' : 'text-center'}`}>{h}</div>
                                            ))}
                                        </div>
                                        <div className="divide-y divide-line/50 overflow-y-auto max-h-[450px] custom-scrollbar">
                                            {/* Preview current typing item (Top Priority) */}
                                            {previewOrder?.map((el: any) => (
                                                <div key={el.id} className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1.5fr] p-4 text-center items-center bg-accent/10 border-l-4 border-accent animate-pulse relative overflow-hidden group">
                                                    <div className="absolute inset-0 bg-accent/5 group-hover:bg-accent/10 transition-colors" />
                                                    <div className="text-xs font-bold truncate px-1 text-left text-accent z-10">{el.name || "Preview"}</div>
                                                    <div className="font-mono text-accent font-bold text-xl z-10">{el.number}</div>
                                                    <div className="text-xs text-accent/70 z-10">{el.top || 0}</div>
                                                    <div className="text-xs text-accent/70 z-10">{el.tod || 0}</div>
                                                    <div className="text-xs text-accent/70 z-10">{el.bot || 0}</div>
                                                    <div className="text-xs text-accent font-bold text-right z-10">กำลังพิมพ์...</div>
                                                </div>
                                            ))}

                                            {/* Staged Orders (Reversed: Latest Added at Top) */}
                                            {[...(stagedOrders || [])].reverse().map((el: any) => (
                                                <div key={el.id} className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1.5fr] p-4 text-center items-center hover:bg-surface-2 transition-colors animate-fade-in group border-l-4 border-transparent hover:border-success/30">
                                                    <div className="text-xs font-bold truncate px-1 text-left text-customer" style={{ "--customer": el.color } as React.CSSProperties}>{el.name}</div>
                                                    <div className="font-mono text-success font-bold text-xl">{el.number}</div>
                                                    <div className="text-xs text-ink-2">{el.top || 0}</div>
                                                    <div className="text-xs text-ink-2">{el.tod || 0}</div>
                                                    <div className="text-xs text-ink-2">{el.bot || 0}</div>
                                                    <button
                                                        onClick={() => removeStagedOrder(el.id)}
                                                        aria-label={`ลบเลข ${el.number} ออกจากรายการ`}
                                                        className="text-ink-3 hover:text-danger transition-all h-11 w-11 flex items-center justify-center ml-auto bg-surface/50 rounded-lg hover:bg-danger/10"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                </div>
                                            ))}

                                            {stagedOrders?.length === 0 && previewOrder?.length === 0 && (
                                                <div className="flex flex-col items-center justify-center py-20 text-ink-4 gap-3">
                                                    <div className="p-4 bg-surface/50 rounded-full">
                                                        <Eye size={32} className="opacity-20" />
                                                    </div>
                                                    <p className="text-sm font-medium italic">ยังไม่มีรายการสะสม...</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
            </Sheet>
        </>
    )
}

export default AddSetNumbers