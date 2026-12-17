import React from 'react';
import { Receipt } from 'lucide-react';
import type { SummaryOrder } from '@/types/order';

interface SummaryCardProps {
    el: SummaryOrder;
    onViewDetails: (userSummary: SummaryOrder) => void;
    onPaidOrder: (isPaid: boolean, id: string) => void;
}

/** One customer on the summary page, on phones (Milestone 6); the table row is used from `sm` up. */
export const SummaryCard = ({ el, onViewDetails, onPaidOrder }: SummaryCardProps) => (
    <li className="space-y-2 px-4 py-3" style={{ "--customer": el.color } as React.CSSProperties}>
        <div className="flex items-center gap-2">
            <span aria-hidden className="h-3 w-3 shrink-0 rounded-full bg-customer" />
            <span className="min-w-0 flex-1 truncate font-semibold text-customer">{el.name}</span>
            <span className="shrink-0 font-bold text-ink">{el.sum.toLocaleString('th-TH')} บาท</span>
        </div>
        <p className="pl-5 text-sm text-ink-3">
            บน <span className="font-mono font-semibold text-accent">{el.top || "-"}</span>
            {" · "}โต๊ด <span className="font-mono font-semibold text-success">{el.tod || "-"}</span>
            {" · "}ล่าง <span className="font-mono font-semibold text-warning">{el.bot || "-"}</span>
        </p>
        <div className="grid grid-cols-2 gap-2 pl-5">
            <button
                type="button"
                onClick={() => onViewDetails(el)}
                aria-label={`ดูบิลของ ${el.name}`}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 text-sm text-ink-2 hover:border-accent/40 hover:text-accent"
            >
                <Receipt size={16} aria-hidden /> บิล
            </button>
            <label className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm font-medium ${el.isPaid ? "border-success/40 bg-success/10 text-success" : "border-line bg-surface-2 text-ink-2"}`}>
                <input
                    type="checkbox"
                    checked={el.isPaid ?? false}
                    onChange={(ev) => onPaidOrder(ev.target.checked, el.id)}
                    aria-label={`${el.name} จ่ายเงินแล้ว`}
                    className="h-5 w-5 accent-[var(--success-solid)]"
                />
                จ่ายแล้ว
            </label>
        </div>
    </li>
);
