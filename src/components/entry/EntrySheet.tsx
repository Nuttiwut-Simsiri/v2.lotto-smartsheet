"use client"
import { useRef, useState } from "react";
import { PlusCircle, X, Check } from "lucide-react";
import { useMainStore } from "@/hooks/useMainStore";
import { useClientStore } from "@/hooks/useClientStore";
import { orderTotals } from "@/domain/totals";
import { stringToColor } from "@/utils/colors";
import { Sheet, closeSheetOf } from "@/components/ui/Sheet";
import { Button, IconButton } from "@/components/ui/Button";
import { CustomerPicker } from "./CustomerPicker";
import { EntryOptions, EntryPad, type EntryField } from "./EntryFields";
import { useMediaQuery, WIDE } from "@/hooks/useMediaQuery";
import { PendingList } from "./PendingList";

/**
 * "เพิ่ม" button and the order entry sheet (Milestone 4).
 * Same flow as before: entries are added to a pending list, and "บันทึก"
 * moves them all into the round. Phones: full screen, with the number pad
 * pinned at the bottom. Tablet and wider: form and pending list side by side.
 */
export default function EntrySheet() {
    const modalRef = useRef<HTMLDialogElement>(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState<EntryField>("number");
    const wide = useMediaQuery(WIDE);
    const pendingCount = useClientStore(useMainStore, (s) => s.stagedOrders.length) ?? 0;

    const editNewOrder = useMainStore((s) => s.editNewOrder);

    const onOpen = () => {
        const tm = Date.now();
        // a fresh form: no name, no number; price and type stay as last used
        editNewOrder({ name: "", color: stringToColor("Guest", tm), tm, number: "" });
        setActive("number");
        setOpen(true);
        modalRef.current?.showModal();
    };

    return (
        <>
            <Button variant="primary" className="relative flex-1 sm:flex-none sm:px-6" onClick={onOpen}>
                <PlusCircle size={20} aria-hidden />
                <span>เพิ่ม</span>
                {pendingCount > 0 && (
                    <span className="rounded-full bg-on-solid/20 px-2 text-sm" aria-label={`รอบันทึก ${pendingCount} รายการ`}>
                        {pendingCount}
                    </span>
                )}
            </Button>

            <Sheet
                ref={modalRef}
                title="เพิ่มรายการ"
                size="xl"
                tall
                onClose={() => setOpen(false)}
                header={
                    <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-1.5 sm:px-6">
                        <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                            <PlusCircle className="text-accent" size={20} aria-hidden /> เพิ่มรายการ
                        </h2>
                        <IconButton aria-label="ปิด" onClick={(e) => closeSheetOf(e.currentTarget)}>
                            <X size={22} />
                        </IconButton>
                    </div>
                }
                footer={open ? (
                    <div className="space-y-3">
                        {!wide && <PadForMain active={active} onActiveChange={setActive} />}
                        <SaveBar onSaved={() => modalRef.current?.close()} />
                    </div>
                ) : null}
            >
                {open && (wide ? (
                    // tablet: form | pending list; desktop: form | pad | pending list
                    <div className="grid grid-cols-2 items-start gap-x-8 gap-y-4 p-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                        <div className="col-start-1 row-start-1 space-y-4">
                            <CustomerPicker />
                            <EntryOptions />
                        </div>
                        <div className="col-start-1 row-start-2 lg:col-start-2 lg:row-start-1">
                            <PadForMain active={active} onActiveChange={setActive} />
                        </div>
                        <div className="col-start-2 row-span-2 row-start-1 lg:col-start-3 lg:row-span-1">
                            <PendingList />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4 p-4">
                        <CustomerPicker />
                        <EntryOptions />
                        <PendingList />
                    </div>
                ))}
            </Sheet>
        </>
    );
}

function PadForMain(props: { active: EntryField; onActiveChange: (f: EntryField) => void }) {
    const preview = useMainStore((s) => s.previewOrder);
    const stageCurrentOrder = useMainStore((s) => s.stageCurrentOrder);
    return <EntryPad preview={preview} onSubmit={stageCurrentOrder} {...props} />;
}

function SaveBar({ onSaved }: { onSaved: () => void }) {
    const staged = useMainStore((s) => s.stagedOrders);
    const commitStagedOrders = useMainStore((s) => s.commitStagedOrders);
    const totals = orderTotals(staged);
    return (
        <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 leading-tight">
                <div className="text-sm text-ink-3">รอบันทึก {staged.length} รายการ</div>
                <div className="text-lg font-bold text-ink">{totals.total.toLocaleString()} บาท</div>
            </div>
            <Button
                variant="primary"
                disabled={staged.length === 0}
                onClick={() => { commitStagedOrders(); onSaved(); }}
                className="disabled:opacity-40"
            >
                <Check size={20} aria-hidden /> บันทึก
            </Button>
        </div>
    );
}
