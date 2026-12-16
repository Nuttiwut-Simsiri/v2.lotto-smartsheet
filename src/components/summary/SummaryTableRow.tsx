import React from 'react';
import { Receipt, Check } from 'lucide-react';

interface SummaryRowProps {
    el: any;
    onViewDetails: (userSummary: any) => void;
    onPaidOrder: (isPaid: boolean, id: string) => void;
}

export const SummaryTableRow = ({ el, onViewDetails, onPaidOrder }: SummaryRowProps) => {
    return (
        <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1.2fr_0.5fr] items-center p-4 hover:bg-surface-2/20 transition-colors group">
            <div className="text-sm font-semibold px-2 truncate text-customer" style={{ "--customer": el.color } as React.CSSProperties}>
                {el.name}
            </div>

            <div className="flex justify-center px-2">
                <button
                    type="button"
                    data-testid="view-bill"
                    onClick={() => onViewDetails(el)}
                    aria-label={`ดูบิลของ ${el.name}`}
                    className="flex h-11 w-full max-w-24 items-center justify-center gap-2 rounded-lg border border-line bg-surface-2 text-sm text-ink-2 transition-colors hover:border-accent/40 hover:bg-accent/10 hover:text-accent"
                >
                    <Receipt size={16} aria-hidden /> บิล
                </button>
            </div>

            <div className="text-sm text-center text-accent font-medium">
                {el.top || "-"}
            </div>

            <div className="text-sm text-center text-success font-medium">
                {el.tod || "-"}
            </div>

            <div className="text-sm text-center text-warning font-medium">
                {el.bot || "-"}
            </div>

            <div className="text-sm font-bold text-center text-danger">
                {el.sum?.toLocaleString('th-TH') || 0}
            </div>

            <div className="flex justify-center">
                <label className="relative flex h-11 w-11 cursor-pointer items-center justify-center">
                    <input
                        type="checkbox"
                        checked={el.isPaid ?? false}
                        className="sr-only peer"
                        aria-label={`${el.name} จ่ายเงินแล้ว`}
                        onChange={(ev) => onPaidOrder(ev.target.checked, el.id)}
                    />
                    <div className="w-7 h-7 bg-surface-2 border border-line-strong rounded-lg peer-checked:bg-success-solid peer-checked:border-success-solid peer-focus-visible:outline-2 peer-focus-visible:outline-accent transition-all flex items-center justify-center">
                        <Check size={16} className={`text-on-solid transition-opacity ${el.isPaid ? 'opacity-100' : 'opacity-0'}`} aria-hidden />
                    </div>
                </label>
            </div>
        </div>
    );
};
