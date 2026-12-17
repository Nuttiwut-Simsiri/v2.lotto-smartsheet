"use client"
import { type ReactNode, type Ref } from "react";
import { X } from "lucide-react";
import { cx } from "./cx";

interface SheetProps {
    /** The <dialog>; open it with ref.current.showModal(). */
    ref?: Ref<HTMLDialogElement>;
    /** Accessible name; also shown as the heading unless `header` is given. */
    title: string;
    /** Replaces the default title row (keep a close control in it). */
    header?: ReactNode;
    /** Sticky area under the content, for the main actions. */
    footer?: ReactNode;
    /** Max width on tablet/desktop. */
    size?: "sm" | "md" | "lg" | "xl";
    /** Full screen on phones (for long forms such as order entry). */
    tall?: boolean;
    onClose?: () => void;
    children: ReactNode;
    className?: string;
}

const WIDTH = { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-3xl", xl: "sm:max-w-5xl" };

/**
 * Native <dialog> (replaces DaisyUI's modal). On phones it is a bottom sheet;
 * from the `sm` breakpoint a centred panel. Escape and a tap outside the panel
 * close it; the browser keeps focus inside while it is open.
 */
export function Sheet({ ref, title, header, footer, size = "md", tall = false, onClose, children, className }: SheetProps) {
    const close = (dialog: HTMLDialogElement | null) => dialog?.close();

    return (
        <dialog
            ref={ref}
            aria-label={title}
            className="sheet"
            onClose={(e) => {
                // React passes a nested sheet's close event up to this one; only our own counts
                if (e.target === e.currentTarget) onClose?.();
            }}
            onClick={(e) => {
                // a click on the dialog element itself (not the panel) is a tap outside
                if (e.target === e.currentTarget) close(e.currentTarget);
            }}
        >
            <div
                className="flex h-full w-full items-end justify-center sm:items-center sm:p-6"
                onClick={(e) => {
                    if (e.target === e.currentTarget) close(e.currentTarget.closest("dialog"));
                }}
            >
                <div
                    className={cx(
                        "sheet-panel flex w-full flex-col overflow-hidden bg-surface text-ink shadow-raised",
                        tall
                            ? "h-dvh max-h-dvh pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:h-auto sm:pt-0"
                            : "max-h-[92dvh] rounded-t-3xl border-t border-line pb-[env(safe-area-inset-bottom)]",
                        "sm:max-h-[88dvh] sm:rounded-3xl sm:border sm:pb-0",
                        WIDTH[size],
                        className,
                    )}
                >
                    {header ?? (
                        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-6">
                            <h2 className="text-lg font-bold text-ink">{title}</h2>
                            <button
                                type="button"
                                aria-label="ปิด"
                                onClick={(e) => close(e.currentTarget.closest("dialog"))}
                                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink"
                            >
                                <X size={22} />
                            </button>
                        </div>
                    )}
                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
                    {footer && <div className="border-t border-line bg-surface px-5 py-3 sm:px-6">{footer}</div>}
                </div>
            </div>
        </dialog>
    );
}

/** Closes the sheet that contains the clicked element. */
export const closeSheetOf = (el: Element | null) => (el?.closest("dialog") as HTMLDialogElement | null)?.close();
