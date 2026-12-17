import { generate } from 'promptparse';
import { QRCodeSVG } from 'qrcode.react';
import { useMemo, useState } from 'react';
import { FitToWidth } from '@/components/ui/FitToWidth';
import { CONGRATS_PAGE as P } from './congratsTier';
import { fitAmount } from './fitAmount';
import { Diamond, Ornament, SoftShadow, WaveBand } from './slipArt';
import type { PastDebt } from '@/domain/customers';
import { thaiShortDate } from '@/utils/thaiDate';

interface BillSlipProps {
    shareRef: React.RefObject<HTMLDivElement | null>;
    selectedUser: any;
    categoryBreakdown: { top: number; tod: number; bot: number };
    showQRCode: boolean;
    /** Unpaid earlier rounds to add to the amount and the QR (2026-12-17); empty for none. */
    debts?: PastDebt[];
}

// The slip is shared as an image, so its colours are fixed (not the app theme):
// the same ivory page and maroon as the congratulation slip. Kept safe for
// html-to-image on iPad: no box-shadow, blur, text-shadow or letter-spacing on
// Thai text (each has broken the image before); the pattern is SVG lines and
// the shadow see-through layers (slipArt.tsx). The watermark is a wave rope,
// unlike the congratulation slip's rosette; the card is pearl (owner's choice).
const CARD = {
    finish: 'linear-gradient(135deg, #fffdf9 0%, #e9e1d6 36%, #fbf7f1 60%, #ddd2c4 100%)',
    base: '#efe7dc',
    edge: '#cbbba8',
    engraving: 'rgba(150, 120, 100, 0.2)',
    amount: '#6e2027',
    text: '#3d2523',
    soft: '#7d6a62',
    rule: 'rgba(110, 32, 39, 0.16)',
};
const ROW = { even: 'rgba(255, 255, 255, 0.8)', odd: 'rgba(255, 255, 255, 0.5)', head: 'rgba(110, 32, 39, 0.06)', total: 'rgba(110, 32, 39, 0.08)' };
const FAINT = '#cdbab0';
const COLS = 'grid grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]';

/** Width left for the amount on the card (552 px inside) after "บาท". */
const AMOUNT_WIDTH = 440;

const baht = (n: number) => (n || 0).toLocaleString();

/** A customer's bill (redesigned 2026-12-17: total and QR first, then the numbers in typing order). */
export const BillSlip = ({ shareRef, selectedUser, categoryBreakdown, showQRCode, debts = [] }: BillSlipProps) => {
    // Date and time are captured once, when the slip first mounts (same as before).
    const [{ formattedDate, formattedTime }] = useState(() => {
        const today = new Date();
        return {
            formattedDate: today.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' }),
            formattedTime: today.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
        };
    });

    // To pay = this round + unpaid earlier rounds (prizes are paid out separately)
    const thisRound: number = selectedUser?.sum || 0;
    const toPay = thisRound + debts.reduce((s, d) => s + d.amount, 0);

    const qrValue = useMemo(() => {
        if (!toPay || !showQRCode) return "";
        return generate.anyId({
            type: 'MSISDN',
            target: process.env.NEXT_PUBLIC_PROMPTPAY_ID || "",
            amount: toPay
        });
    }, [toPay, showQRCode]);

    const details: any[] = selectedUser?.details ?? [];
    const withQR = showQRCode && !!qrValue;
    const amount = baht(toPay);

    return (
        <div className="flex-1 overflow-y-auto custom-scrollbar p-0 bg-slate-100">
            {/* the preview is scaled to fit; the shared image is always 720 px wide */}
            <div className="w-full px-3 py-6 sm:px-6 sm:py-10">
                <FitToWidth width={720}>
                    <div
                        ref={shareRef}
                        style={{ width: '720px', minWidth: '720px', backgroundColor: P.background, backgroundImage: P.gradient, color: P.ink }}
                        className="relative flex-shrink-0 overflow-hidden"
                    >
                        <div style={{ height: 12, backgroundImage: P.bar, backgroundColor: P.maroon }} />
                        <div style={{ height: 2, backgroundColor: P.barGold }} />

                        <div className="relative overflow-hidden">
                            {/* engraved watermarks and a fine frame with corner gems */}
                            <div className="pointer-events-none absolute" style={{ left: 0, top: 40 }}>
                                <WaveBand width={720} height={190} color={P.watermark} lines={14} waves={2.5} />
                            </div>
                            <div className="pointer-events-none absolute" style={{ left: 0, top: '46%' }}>
                                <WaveBand width={720} height={220} color={P.watermark} lines={16} waves={2} />
                            </div>
                            <div className="pointer-events-none absolute" style={{ left: 0, bottom: 60 }}>
                                <WaveBand width={720} height={190} color={P.watermark} lines={14} waves={3} />
                            </div>
                            <div className="pointer-events-none absolute" style={{ inset: 20, border: `1px solid ${P.line}` }} />
                            {[{ left: 15, top: 15 }, { right: 15, top: 15 }, { left: 15, bottom: 15 }, { right: 15, bottom: 15 }].map((at, i) => (
                                <div key={i} className="pointer-events-none absolute" style={at}>
                                    <Diamond color={P.maroon} size={10} />
                                </div>
                            ))}

                            {/* Header */}
                            <div className="relative flex items-end justify-between gap-6 px-12 pt-12 pb-8">
                                <div className="min-w-0">
                                    <p className="text-xl font-bold" style={{ color: P.maroon }}>ใบสรุปยอด</p>
                                    <h1 className="mt-1 text-[3.25rem] font-bold leading-tight break-words">
                                        <span className="mr-3 text-3xl font-semibold" style={{ color: P.muted }}>คุณ</span>
                                        {selectedUser?.name}
                                    </h1>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="text-xl font-semibold">{formattedDate}</p>
                                    <p className="text-lg" style={{ color: P.muted }}>เวลา {formattedTime} น.</p>
                                </div>
                            </div>

                            {/* Amount to pay on a card, the QR under it */}
                            <div className="relative mx-12">
                                <SoftShadow radius={28} />
                                <div
                                    className="relative overflow-hidden rounded-[28px]"
                                    style={{ backgroundImage: CARD.finish, backgroundColor: CARD.base, border: `1px solid ${CARD.edge}` }}
                                >
                                    <div className="pointer-events-none absolute" style={{ left: 0, top: 24 }}>
                                        <WaveBand width={624} height={150} color={CARD.engraving} lines={12} waves={2} />
                                    </div>
                                    <div className="pointer-events-none absolute rounded-[20px]" style={{ inset: 12, border: `1px solid ${CARD.engraving}` }} />

                                    <div className="relative p-9">
                                        <p className="text-2xl" style={{ color: CARD.soft }}>{debts.length > 0 ? 'ยอดที่ต้องชำระ รวมยอดค้าง' : 'ยอดที่ต้องชำระ'}</p>
                                        {/* the amount shrinks for long numbers so "บาท" always stays on the card */}
                                        <p className="mt-3 flex items-baseline gap-3 font-bold leading-none" style={{ color: CARD.amount }}>
                                            <span className="tabular-nums" style={{ fontSize: fitAmount(amount, AMOUNT_WIDTH, 88) }}>{amount}</span>
                                            <span className="text-[2rem]">บาท</span>
                                        </p>

                                        {debts.length > 0 && (
                                            <div className="mt-6 space-y-2 text-2xl">
                                                <div className="flex items-baseline justify-between gap-6" style={{ color: CARD.text }}>
                                                    <span>ยอดงวดนี้</span>
                                                    <span className="shrink-0 font-semibold tabular-nums">{baht(thisRound)} บาท</span>
                                                </div>
                                                {debts.map((d) => (
                                                    <div key={d.roundId} className="flex items-baseline justify-between gap-6" style={{ color: CARD.amount }}>
                                                        <span>ค้างงวดก่อน (ปิด {thaiShortDate(d.closedAt)})</span>
                                                        <span className="shrink-0 font-semibold tabular-nums">{baht(d.amount)} บาท</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {withQR && (
                                            <>
                                                <div className="my-8" style={{ height: 1, backgroundColor: CARD.rule }} />
                                                <div className="flex items-center gap-7">
                                                    <div className="shrink-0 rounded-[20px] bg-white p-4" style={{ border: `3px solid ${P.barGold}` }}>
                                                        <QRCodeSVG value={qrValue} size={260} level="M" marginSize={2} />
                                                    </div>
                                                    <div className="min-w-0 flex-1 space-y-3">
                                                        <p className="inline-flex items-center rounded-lg px-3 py-1 text-xl font-bold" style={{ backgroundColor: P.maroon, color: P.barText }}>
                                                            พร้อมเพย์
                                                        </p>
                                                        <p className="text-2xl font-semibold leading-snug" style={{ color: CARD.text }}>สแกนด้วยแอปธนาคาร</p>
                                                        <p className="text-xl leading-snug" style={{ color: CARD.soft }}>ใส่ยอดเงินไว้ให้แล้ว</p>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Numbers, in the order they were typed */}
                            <div className="relative px-12 pt-12">
                                <div className="flex items-baseline justify-between pb-3">
                                    <h2 className="text-2xl font-bold" style={{ color: P.maroon }}>รายการที่ซื้อ</h2>
                                    <p className="text-xl" style={{ color: P.muted }}>{details.length} รายการ</p>
                                </div>
                                <div className="overflow-hidden rounded-2xl" style={{ border: `1px solid ${P.line}` }}>
                                    <div className={`${COLS} px-6 py-3 text-xl font-semibold`} style={{ backgroundColor: ROW.head, color: P.muted }}>
                                        <span>เลข</span>
                                        <span className="text-center">บน</span>
                                        <span className="text-center">โต๊ด</span>
                                        <span className="text-center">ล่าง</span>
                                        <span className="text-right">รวม</span>
                                    </div>
                                    {details.map((order: any, i: number) => (
                                        <div
                                            key={order.id ?? i}
                                            className={`${COLS} items-center px-6 py-3`}
                                            style={{ backgroundColor: i % 2 ? ROW.odd : ROW.even, borderTop: `1px solid ${P.line}` }}
                                        >
                                            <span className="font-mono text-[2.25rem] font-bold leading-tight">{order.number}</span>
                                            {[order.top, order.tod, order.bot].map((v: number, k: number) => (
                                                <span key={k} className="text-center text-2xl tabular-nums" style={{ color: v > 0 ? P.ink : FAINT }}>
                                                    {v > 0 ? baht(v) : '–'}
                                                </span>
                                            ))}
                                            <span className="text-right text-2xl font-bold tabular-nums">
                                                {baht((order.top || 0) + (order.tod || 0) + (order.bot || 0))}
                                            </span>
                                        </div>
                                    ))}
                                    <div
                                        className={`${COLS} items-center px-6 py-4 text-2xl font-bold tabular-nums`}
                                        style={{ backgroundColor: ROW.total, borderTop: `1px solid ${P.line}` }}
                                    >
                                        <span>รวม</span>
                                        <span className="text-center">{baht(categoryBreakdown.top)}</span>
                                        <span className="text-center">{baht(categoryBreakdown.tod)}</span>
                                        <span className="text-center">{baht(categoryBreakdown.bot)}</span>
                                        <span className="text-right" style={{ color: P.maroon }}>{baht(thisRound)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Thanks */}
                            <div className="relative px-12 pt-10 pb-12 text-center">
                                <p className="text-[1.75rem] font-bold" style={{ color: P.maroon }}>ขอบคุณที่อุดหนุนค่ะ</p>
                                <div className="mt-5"><Ornament color={P.maroon} width={70} /></div>
                            </div>
                        </div>

                        {/* Good luck */}
                        <div style={{ backgroundImage: P.bar, backgroundColor: P.maroon }}>
                            <div style={{ height: 2, backgroundColor: P.barGold }} />
                            <div className="flex items-center justify-center gap-5 px-10 py-5">
                                <Diamond color={P.barGold} />
                                <p className="text-2xl font-bold" style={{ color: P.barText }}>ขอให้โชคดี ถูกรางวัลงวดนี้นะคะ</p>
                                <Diamond color={P.barGold} />
                            </div>
                        </div>
                    </div>
                </FitToWidth>
            </div>
        </div>
    );
};
