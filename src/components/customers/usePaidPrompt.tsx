"use client"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Sheet, closeSheetOf } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { pastDebts, type PastDebt } from "@/domain/customers";
import { setPastRoundsPaid, useRoundStore } from "@/hooks/useRoundStore";
import { thaiShortDate } from "@/utils/thaiDate";

interface Pending {
    name: string;
    debts: PastDebt[];
    /** Marks this round paid. */
    apply: () => void;
}

/**
 * Marking a customer paid for this round, when they still owe for an earlier
 * round, first asks whether the old rounds were paid too (owner's choice
 * 2026-12-17). Unmarking, or a customer with nothing owed, changes at once.
 * Closing the question without choosing changes nothing.
 */
export function usePaidPrompt(): { askPaid: (name: string, paid: boolean, apply: () => void) => void; paidPrompt: ReactNode } {
    const ref = useRef<HTMLDialogElement>(null);
    const [pending, setPending] = useState<Pending | null>(null);

    const askPaid = useCallback((name: string, paid: boolean, apply: () => void) => {
        const debts = paid ? pastDebts(useRoundStore.getState().history, name) : [];
        if (debts.length === 0) {
            apply();
            return;
        }
        setPending({ name, debts, apply });
    }, []);

    useEffect(() => {
        if (pending && !ref.current?.open) ref.current?.showModal();
    }, [pending]);

    const owed = pending?.debts.reduce((s, d) => s + d.amount, 0) ?? 0;

    const paidPrompt = (
        <Sheet
            ref={ref}
            title="รับเงินยอดค้างงวดก่อนด้วยไหม?"
            size="sm"
            onClose={() => setPending(null)}
            footer={
                <div className="flex flex-col gap-2 sm:flex-row-reverse">
                    <Button
                        variant="success"
                        className="flex-1"
                        onClick={(e) => {
                            if (pending) {
                                pending.apply();
                                setPastRoundsPaid(pending.name, pending.debts.map((d) => d.roundId), true);
                            }
                            closeSheetOf(e.currentTarget);
                        }}
                    >
                        รับครบ รวมยอดค้างด้วย
                    </Button>
                    <Button
                        className="flex-1"
                        onClick={(e) => {
                            pending?.apply();
                            closeSheetOf(e.currentTarget);
                        }}
                    >
                        เฉพาะงวดนี้
                    </Button>
                </div>
            }
        >
            {pending && (
                <div className="space-y-3 px-5 py-4 text-ink-2 sm:px-6">
                    <p>
                        <strong className="text-ink">{pending.name}</strong> ยังค้างจากงวดก่อน รวม{" "}
                        <strong className="text-danger">{owed.toLocaleString()} บาท</strong>
                    </p>
                    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                        {pending.debts.map((d) => (
                            <li key={d.roundId} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                                <span>งวดปิด {thaiShortDate(d.closedAt)}</span>
                                <span className="font-semibold text-ink">{d.amount.toLocaleString()} บาท</span>
                            </li>
                        ))}
                    </ul>
                    <p className="text-sm text-ink-3">ถ้ารับครบ งวดเก่าจะถูกติ๊ก &quot;จ่ายแล้ว&quot; ด้วย แก้กลับได้ในหน้าลูกค้า</p>
                </div>
            )}
        </Sheet>
    );

    return { askPaid, paidPrompt };
}
