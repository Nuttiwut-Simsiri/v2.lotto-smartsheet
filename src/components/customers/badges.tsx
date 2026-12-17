import { Check, Clock, History, Trophy } from "lucide-react";

const BADGE = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap";

/** "จ่ายแล้ว" or "ค้างจ่าย" for this round. */
export function PaidBadge({ paid }: { paid: boolean }) {
    return paid ? (
        <span className={`${BADGE} bg-success/10 text-success`}><Check size={12} strokeWidth={3} aria-hidden />จ่ายแล้ว</span>
    ) : (
        <span className={`${BADGE} bg-warning/10 text-warning`}><Clock size={12} strokeWidth={2.5} aria-hidden />ค้างจ่าย</span>
    );
}

/** Prize won with the results entered so far. */
export function PrizeBadge({ amount }: { amount: number }) {
    return <span className={`${BADGE} bg-info/10 text-info`}><Trophy size={12} strokeWidth={2.5} aria-hidden />ถูก {amount.toLocaleString()} บาท</span>;
}

/** Still owed from earlier rounds (owner's request 2026-12-17). */
export function DebtBadge({ amount }: { amount: number }) {
    return <span className={`${BADGE} bg-danger/10 text-danger`}><History size={12} strokeWidth={2.5} aria-hidden />ค้างงวดก่อน {amount.toLocaleString()}</span>;
}
