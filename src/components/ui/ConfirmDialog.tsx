"use client"
import { type ReactNode, type Ref } from "react";
import { Sheet, closeSheetOf } from "./Sheet";
import { Button } from "./Button";

interface ConfirmDialogProps {
    ref?: Ref<HTMLDialogElement>;
    title: string;
    children: ReactNode;
    confirmLabel: string;
    cancelLabel?: string;
    tone?: "danger" | "primary";
    onConfirm: () => void;
}

/** A question with Cancel / Confirm, built on Sheet. */
export function ConfirmDialog({ ref, title, children, confirmLabel, cancelLabel = "ยกเลิก", tone = "primary", onConfirm }: ConfirmDialogProps) {
    return (
        <Sheet
            ref={ref}
            title={title}
            size="sm"
            footer={
                <div className="flex gap-3">
                    <Button className="flex-1" onClick={(e) => closeSheetOf(e.currentTarget)}>{cancelLabel}</Button>
                    <Button
                        className="flex-1"
                        variant={tone === "danger" ? "danger" : "primary"}
                        onClick={(e) => {
                            closeSheetOf(e.currentTarget);
                            onConfirm();
                        }}
                    >
                        {confirmLabel}
                    </Button>
                </div>
            }
        >
            <div className="space-y-2 px-5 py-4 text-ink-2 sm:px-6">{children}</div>
        </Sheet>
    );
}
