"use client"
import { Plus } from "lucide-react";
import { useMainStore } from "@/hooks/useMainStore";
import {
    ENTRY_ERROR_TEXT, QUICK_AMOUNTS, cleanNumberInput, cleanPriceInput, pressNumberKey, pressPriceKey,
    validateNewOrder, type PadKey,
} from "@/domain/entry";
import type { Order } from "@/types/order";
import { cx } from "@/components/ui/cx";
import { BetTypePicker } from "./BetTypePicker";
import { NumberPad } from "./NumberPad";

// The entry form shared by the main entry sheet and a customer's edit sheet.
// It edits the store's `newOrders`, as the old forms did. It comes in two
// parts so that on phones the pad part can sit pinned at the bottom of the
// sheet: typing a number and pressing "เพิ่ม" then never needs scrolling.

export type EntryField = "number" | "price";

/** Quick amounts and the bet type: usually set once per customer. */
export function EntryOptions() {
    const price = useMainStore((s) => s.newOrders.price ?? 0);
    const setType = useMainStore((s) => s.newOrders.setType);
    const numberLength = useMainStore((s) => (s.newOrders.number ?? "").length);
    const editNewOrder = useMainStore((s) => s.editNewOrder);

    return (
        <div className="space-y-3">
            <div className="space-y-1">
                <span className="text-sm font-semibold text-ink-2" id="quick-amounts">ราคาด่วน (บาท)</span>
                <div className="grid grid-cols-5 gap-2" role="group" aria-labelledby="quick-amounts">
                    {QUICK_AMOUNTS.map((amount) => (
                        <button
                            key={amount}
                            type="button"
                            aria-pressed={price === amount}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => editNewOrder({ price: amount })}
                            className={cx(
                                "min-h-11 rounded-xl border font-mono text-base font-semibold transition-colors",
                                price === amount ? "border-accent bg-accent/15 text-accent" : "border-line bg-surface text-ink-2 hover:bg-surface-2",
                            )}
                        >
                            {amount}
                        </button>
                    ))}
                </div>
            </div>
            <div className="space-y-1">
                <span className="text-sm font-semibold text-ink-2">ประเภท</span>
                <BetTypePicker setType={setType} numberLength={numberLength} onChange={(t) => editNewOrder({ setType: t })} />
            </div>
        </div>
    );
}

interface EntryPadProps {
    /** What the current entry would add (the store's preview for this form). */
    preview: Order[];
    /** Adds the current entry; called only when it is valid. */
    onSubmit: () => void;
    active: EntryField;
    onActiveChange: (field: EntryField) => void;
}

const FIELD = "w-full rounded-xl border-2 bg-surface-2 px-3 py-1 text-center font-mono text-3xl font-bold text-ink outline-none transition-colors placeholder:text-ink-4";

/** Number and price fields, what will be added, and the number pad. */
export function EntryPad({ preview, onSubmit, active, onActiveChange }: EntryPadProps) {
    const newOrders = useMainStore((s) => s.newOrders);
    const editNewOrder = useMainStore((s) => s.editNewOrder);

    const number = newOrders.number ?? "";
    const price = newOrders.price ?? 0;
    const error = validateNewOrder(newOrders);
    const previewTotal = preview.reduce((sum, o) => sum + o.top + o.tod + o.bot, 0);

    const submit = () => {
        if (validateNewOrder(useMainStore.getState().newOrders)) return;
        onSubmit();
        onActiveChange("number");
    };

    const onKey = (key: PadKey) => {
        if (active === "number") editNewOrder({ number: pressNumberKey(number, key) });
        else editNewOrder({ price: pressPriceKey(price, key) });
    };

    const field = (f: EntryField) => cx(FIELD, active === f ? "border-accent" : "border-line");
    const onEnter = (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); submit(); } };

    return (
        <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
                <label className="block">
                    <span className="text-xs font-semibold text-ink-2">เลข</span>
                    <input
                        className={field("number")}
                        inputMode="none"
                        autoComplete="off"
                        placeholder="000"
                        value={number}
                        onFocus={() => onActiveChange("number")}
                        onClick={() => onActiveChange("number")}
                        onChange={(e) => editNewOrder({ number: cleanNumberInput(e.target.value) })}
                        onKeyDown={onEnter}
                    />
                </label>
                <label className="block">
                    <span className="text-xs font-semibold text-ink-2">ราคา (บาท)</span>
                    <input
                        className={field("price")}
                        inputMode="none"
                        autoComplete="off"
                        placeholder="0"
                        value={price > 0 ? String(price) : ""}
                        onFocus={() => onActiveChange("price")}
                        onClick={() => onActiveChange("price")}
                        onChange={(e) => editNewOrder({ price: cleanPriceInput(e.target.value) })}
                        onKeyDown={onEnter}
                    />
                </label>
            </div>

            <div className="flex min-h-9 items-center rounded-lg bg-surface-2/60 px-3 py-1 text-sm" aria-live="polite">
                {error && number ? (
                    <p role="alert" className="font-medium text-danger">{ENTRY_ERROR_TEXT[error]}</p>
                ) : !error && preview.length > 0 ? (
                    <p className="min-w-0 truncate text-ink-2">
                        <span className="font-mono font-bold text-accent">{preview.map((o) => o.number).join(" ")}</span>
                        {" · "}{newOrders.setType || "บน"} · {preview.length} รายการ · <strong className="text-ink">{previewTotal.toLocaleString()}</strong> บาท
                    </p>
                ) : (
                    <p className="text-ink-3">พิมพ์เลข 2 หรือ 3 หลัก แล้วกด เพิ่ม</p>
                )}
            </div>

            <NumberPad
                onKey={onKey}
                onSubmit={submit}
                submitDisabled={!!error}
                submit={<><Plus size={20} aria-hidden /> เพิ่ม</>}
            />
        </div>
    );
}
