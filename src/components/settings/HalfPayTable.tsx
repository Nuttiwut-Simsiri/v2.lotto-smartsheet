"use client"
import { useMemo, useState } from "react";
import { useClientStore } from "@/hooks/useClientStore";
import { useRewardnHPStore } from "@/hooks/useRewardStore";
import { Calendar, AlertCircle, Info } from 'lucide-react';
import { halfPayPreview } from "@/domain/halfPay";
import { PAYOUT_RATES } from "@/domain/rates";
import { evaluateOrder } from "@/domain/prize";
import type { HPNumbersProps } from "@/types/rewards";

const KEY_THREE = "3 บน เต็ง โต๊ด";
const KEY_TWO = "2 บน-ล่าง";

export default function HalfPayTable() {
    const stored = useClientStore(useRewardnHPStore, (state: { HPNumbers: HPNumbersProps }) => state.HPNumbers)

    if (!stored) return <div className="space-y-6 animate-pulse">
        <div className="h-40 bg-surface-2/50 rounded-2xl" />
        <div className="h-40 bg-surface-2/50 rounded-2xl" />
    </div>;

    const three = stored.threeDigit?.[1] ?? "";
    const two = stored.twoDigit?.[1] ?? "";

    const today_formatted = new Date().toLocaleDateString('th-TH', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-2 text-ink">
                    <Calendar size={18} className="text-accent" />
                    <span className="font-semibold">{today_formatted}</span>
                </div>
                <div className="flex items-center gap-2 text-warning bg-warning/10 px-3 py-1 rounded-full text-xs font-bold">
                    <AlertCircle size={14} /> จ่ายครึ่งราคา
                </div>
            </div>

            <HalfPayField label="เลข 3 ตัว" storeKey={KEY_THREE} stored={three} />
            <HalfPayField label="เลข 2 ตัว" storeKey={KEY_TWO} stored={two} />

            <HalfPayPreview three={three} two={two} />
            <HalfPayRules />
        </div>
    )
}

/**
 * One list. The text being typed is kept here (the store turns new lines into
 * spaces); a change that arrives from elsewhere, such as another device, is
 * shown as soon as it arrives (it used to need a page reload).
 */
function HalfPayField({ label, storeKey, stored }: { label: string; storeKey: string; stored: string }) {
    const setHPN = useRewardnHPStore((state) => state.setHPN)
    const [text, setText] = useState(stored);
    const [seen, setSeen] = useState(stored);
    if (stored !== seen) {
        setSeen(stored);
        if (stored !== text.split("\n").join(" ")) setText(stored);
    }
    const id = `half-pay-${storeKey === KEY_THREE ? "3" : "2"}`;

    return (
        <div className="space-y-2">
            <label htmlFor={id} className="ml-1 text-sm font-medium text-ink-2">{label}</label>
            <textarea
                id={id}
                className="w-full bg-surface/50 border border-line rounded-2xl p-4 min-h-[120px] text-danger font-mono text-lg focus:border-danger focus:ring-1 focus:ring-danger outline-none transition-all resize-none shadow-inner"
                placeholder="ระบุตัวเลข คั่นด้วยเว้นวรรค..."
                value={text}
                onChange={(ev) => {
                    setText(ev.target.value);
                    setHPN(ev.target.value, storeKey);
                }}
            />
        </div>
    );
}

/** The numbers that will actually pay half, as the prize rules will see them. */
function HalfPayPreview({ three, two }: { three: string; two: string }) {
    const p = useMemo(() => halfPayPreview(three, two), [three, two]);
    if (p.listed.length === 0 && p.invalid.length === 0) return null;
    return (
        <section aria-label="เลขที่จะจ่ายครึ่ง" className="space-y-2 rounded-2xl border border-line bg-surface-2/40 p-4">
            {p.numbers.length > 0 && (
                <>
                    <h4 className="text-sm font-semibold text-ink-2">เลขที่จะจ่ายครึ่ง ({p.numbers.length} เลข รวมเลขกลับ)</h4>
                    <div className="flex flex-wrap gap-1.5">
                        {p.numbers.map((n) => (
                            <span key={n} className={`rounded-lg px-2 py-0.5 font-mono text-sm font-semibold ${p.listed.includes(n) ? "bg-warning/15 text-warning" : "bg-surface-3 text-ink-2"}`}>{n}</span>
                        ))}
                    </div>
                </>
            )}
            {p.invalid.length > 0 && (
                <p role="status" className="text-sm text-danger">
                    ไม่ใช่เลข 2–3 หลัก จึงไม่ถูกนำไปตรวจ: <span className="font-mono font-semibold">{p.invalid.join(" ")}</span>
                </p>
            )}
        </section>
    );
}

/** The half-pay rules in plain words (they are in src/domain/prize.ts). */
function HalfPayRules() {
    // worked out with the real prize rules, so the example always matches what is paid
    const example = evaluateOrder(
        { id: "example", tm: 0, name: "", number: "123", top: 10, tod: 0, bot: 0, sum: 0, color: "" },
        { top3digit: "123" }, PAYOUT_RATES, halfPayPreview("123").numbers,
    ).rewardPrice;
    return (
        <section aria-labelledby="half-pay-rules" className="space-y-2 rounded-2xl border border-accent/20 bg-accent/5 p-4 text-sm text-ink-2">
            <h4 id="half-pay-rules" className="flex items-center gap-2 font-semibold text-accent">
                <Info size={16} aria-hidden /> วิธีคิดเลขจ่ายครึ่ง
            </h4>
            <ul className="list-disc space-y-1 pl-5">
                <li>เลขที่ใส่ไว้ จ่ายรางวัล <b className="text-ink">ครึ่งหนึ่ง</b> ของอัตราปกติ</li>
                <li>นับ <b className="text-ink">เลขกลับ</b> ด้วย เช่น ใส่ 123 แล้ว 132 213 231 312 321 ก็จ่ายครึ่ง ใส่ 45 แล้ว 54 ก็จ่ายครึ่ง</li>
                <li>ใช้กับทุกประเภท (บน ล่าง โต๊ด) และทั้งสองช่องใช้รวมกัน</li>
                <li>ตัวอย่าง: 3 ตัวบน 123 ซื้อ 10 บาท ถูก จ่าย 10 × {PAYOUT_RATES.topThreeDigit} ÷ 2 = <b className="text-ink">{example.toLocaleString()} บาท</b></li>
            </ul>
        </section>
    );
}
