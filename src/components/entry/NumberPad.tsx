"use client"
import { Delete } from "lucide-react";
import type { ReactNode } from "react";
import type { PadKey } from "@/domain/entry";
import { cx } from "@/components/ui/cx";

const DIGITS: PadKey[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

interface NumberPadProps {
    onKey: (key: PadKey) => void;
    /** The bottom-right key (e.g. "เพิ่ม"); without it that key clears the field. */
    submit?: ReactNode;
    onSubmit?: () => void;
    submitDisabled?: boolean;
    className?: string;
}

const KEY = "flex min-h-12 select-none items-center justify-center rounded-xl text-2xl font-semibold transition-colors active:scale-[0.97]";

/**
 * On-screen number pad (owner's decision 2026-12-17), so the phone's own
 * keyboard does not cover the form. Keys do not take focus, so the field
 * being typed into stays highlighted.
 */
export function NumberPad({ onKey, submit, onSubmit, submitDisabled, className }: NumberPadProps) {
    const press = (key: PadKey) => (e: React.PointerEvent | React.MouseEvent) => {
        e.preventDefault();
        onKey(key);
    };
    return (
        <div className={cx("grid grid-cols-3 gap-2", className)} role="group" aria-label="แป้นตัวเลข">
            {DIGITS.map((d) => (
                <button key={d} type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={press(d)}
                    className={cx(KEY, "bg-surface-2 text-ink hover:bg-surface-3 font-mono")}>
                    {d}
                </button>
            ))}
            <button type="button" tabIndex={-1} aria-label="ลบตัวเลข" onMouseDown={(e) => e.preventDefault()} onClick={press("back")}
                className={cx(KEY, "bg-surface-2 text-ink-2 hover:bg-surface-3")}>
                <Delete size={24} aria-hidden />
            </button>
            <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={press("0")}
                className={cx(KEY, "bg-surface-2 text-ink hover:bg-surface-3 font-mono")}>
                0
            </button>
            {submit ? (
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onSubmit} disabled={submitDisabled}
                    className={cx(KEY, "gap-1.5 bg-success-solid text-on-solid text-lg font-bold hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40")}>
                    {submit}
                </button>
            ) : (
                <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={press("clear")}
                    className={cx(KEY, "bg-surface-2 text-ink-2 text-lg hover:bg-surface-3")}>
                    ล้าง
                </button>
            )}
        </div>
    );
}
