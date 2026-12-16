"use client"
import { X } from "lucide-react";
import { useUndoStore } from "@/hooks/useUndoStore";
import { cx } from "./cx";

/**
 * "ลบแล้ว · เลิกทำ" bar. The page copy floats above the tab bar; a sheet that
 * deletes things renders its own `inline` copy, because a modal <dialog>
 * makes everything outside it unclickable.
 */
export function UndoBar({ inline = false }: { inline?: boolean }) {
    const toast = useUndoStore((s) => s.toast);
    const run = useUndoStore((s) => s.run);
    const dismiss = useUndoStore((s) => s.dismiss);

    return (
        <div
            role="status"
            aria-live="polite"
            className={cx(
                inline
                    ? "px-4 pb-3 sm:px-6"
                    : "pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-6",
            )}
        >
            {toast && (
                <div key={toast.key} className="pointer-events-auto flex w-full max-w-md animate-fade-in items-center gap-2 rounded-2xl border border-line-strong bg-surface-3 py-1.5 pl-4 pr-1.5 text-ink shadow-raised">
                    <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium">{toast.message}</span>
                    <button
                        type="button"
                        onClick={run}
                        className="min-h-11 shrink-0 rounded-xl px-3 font-bold text-accent hover:bg-surface-2"
                    >
                        เลิกทำ
                    </button>
                    <button
                        type="button"
                        aria-label="ปิดข้อความ"
                        onClick={dismiss}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-3 hover:bg-surface-2 hover:text-ink"
                    >
                        <X size={18} aria-hidden />
                    </button>
                </div>
            )}
        </div>
    );
}
