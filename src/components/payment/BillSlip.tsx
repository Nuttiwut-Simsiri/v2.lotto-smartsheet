import { generate } from 'promptparse';
import { QRCodeSVG } from 'qrcode.react';
import { useMemo, useState } from 'react';
import { FitToWidth } from '@/components/ui/FitToWidth';

interface BillSlipProps {
    shareRef: React.RefObject<HTMLDivElement | null>;
    selectedUser: any;
    categoryBreakdown: { top: number; tod: number; bot: number };
    showQRCode: boolean;
}

// The slip is shared as an image, so its colours are fixed (not the app theme).
// Kept simple for html-to-image on iPad: no shadows, blur, text-shadow or
// letter-spacing on Thai text (each of these has broken the image before).
const C = {
    ink: '#1f2933',
    muted: '#6b7785',
    faint: '#c4cbd3',
    line: '#e6e9ed',
    soft: '#f4f6f8',
    brand: '#0b4f7c',
    brandSoft: '#e8f1f7',
};

const baht = (n: number) => (n || 0).toLocaleString();

/** A customer's bill (redesigned 2026-12-17: total and QR first, then the numbers). */
export const BillSlip = ({ shareRef, selectedUser, categoryBreakdown, showQRCode }: BillSlipProps) => {
    // Date and time are captured once, when the slip first mounts (same as before).
    const [{ formattedDate, formattedTime }] = useState(() => {
        const today = new Date();
        return {
            formattedDate: today.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' }),
            formattedTime: today.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
        };
    });

    const qrValue = useMemo(() => {
        if (!selectedUser?.sum || !showQRCode) return "";
        return generate.anyId({
            type: 'MSISDN',
            target: process.env.NEXT_PUBLIC_PROMPTPAY_ID || "",
            amount: selectedUser?.sum || 0
        });
    }, [selectedUser?.sum, showQRCode]);

    const details: any[] = selectedUser?.details ?? [];
    const withQR = showQRCode && !!qrValue;

    return (
        <div className="flex-1 overflow-y-auto custom-scrollbar p-0 bg-slate-100">
            {/* the preview is scaled to fit; the shared image is always 720 px wide */}
            <div className="w-full px-3 py-6 sm:px-6 sm:py-10">
                <FitToWidth width={720}>
                    <div
                        ref={shareRef}
                        style={{ width: '720px', minWidth: '720px', backgroundColor: '#ffffff', color: C.ink }}
                        className="relative flex-shrink-0"
                    >
                        <div style={{ height: 10, backgroundColor: C.brand }} />

                        {/* Header */}
                        <div className="flex items-end justify-between gap-6 px-12 pt-10 pb-8">
                            <div className="min-w-0">
                                <p className="text-xl font-bold" style={{ color: C.brand }}>ใบสรุปยอด</p>
                                <h1 className="mt-1 text-[3.25rem] font-bold leading-tight break-words">
                                    <span className="mr-3 text-3xl font-semibold" style={{ color: C.muted }}>คุณ</span>
                                    {selectedUser?.name}
                                </h1>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="text-xl font-semibold">{formattedDate}</p>
                                <p className="text-lg" style={{ color: C.muted }}>เวลา {formattedTime} น.</p>
                            </div>
                        </div>

                        {/* Amount to pay, and the QR next to it */}
                        <div className="mx-12 rounded-[28px] p-8" style={{ backgroundColor: C.brandSoft }}>
                            {withQR ? (
                                <div className="flex items-center gap-8">
                                    <div className="shrink-0 rounded-[20px] bg-white p-4" style={{ border: `3px solid ${C.brand}` }}>
                                        <QRCodeSVG value={qrValue} size={280} level="M" marginSize={2} />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-5">
                                        <div>
                                            <p className="text-2xl font-semibold" style={{ color: C.brand }}>ยอดที่ต้องชำระ</p>
                                            <p className="font-bold leading-none" style={{ color: C.brand }}>
                                                <span className="text-[4.5rem] tabular-nums">{baht(selectedUser?.sum)}</span>
                                                <span className="ml-3 text-3xl">บาท</span>
                                            </p>
                                        </div>
                                        <div className="space-y-2 text-xl leading-snug" style={{ color: C.ink }}>
                                            <p className="inline-flex items-center rounded-lg px-3 py-1 text-xl font-bold text-white" style={{ backgroundColor: C.brand }}>
                                                พร้อมเพย์
                                            </p>
                                            <p>สแกนด้วยแอปธนาคาร</p>
                                            <p style={{ color: C.muted }}>ใส่ยอดเงินไว้ให้แล้ว</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-end justify-between gap-6">
                                    <p className="text-3xl font-semibold" style={{ color: C.brand }}>ยอดที่ต้องชำระ</p>
                                    <p className="font-bold leading-none" style={{ color: C.brand }}>
                                        <span className="text-[5rem] tabular-nums">{baht(selectedUser?.sum)}</span>
                                        <span className="ml-3 text-3xl">บาท</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Numbers */}
                        <div className="px-12 pt-10">
                            <div className="flex items-baseline justify-between pb-3">
                                <h2 className="text-2xl font-bold">รายการที่ซื้อ</h2>
                                <p className="text-xl" style={{ color: C.muted }}>{details.length} รายการ</p>
                            </div>
                            <div className="overflow-hidden rounded-2xl" style={{ border: `2px solid ${C.line}` }}>
                                <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr] px-6 py-3 text-xl font-semibold" style={{ backgroundColor: C.soft, color: C.muted }}>
                                    <span>เลข</span>
                                    <span className="text-center">บน</span>
                                    <span className="text-center">โต๊ด</span>
                                    <span className="text-center">ล่าง</span>
                                    <span className="text-right">รวม</span>
                                </div>
                                {details.map((order: any, i: number) => (
                                    <div
                                        key={order.id ?? i}
                                        className="grid grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr] items-center px-6 py-3"
                                        style={{ backgroundColor: i % 2 ? '#fafbfc' : '#ffffff', borderTop: `1px solid ${C.line}` }}
                                    >
                                        <span className="font-mono text-[2.25rem] font-bold leading-tight">{order.number}</span>
                                        {[order.top, order.tod, order.bot].map((v: number, k: number) => (
                                            <span key={k} className="text-center text-2xl tabular-nums" style={{ color: v > 0 ? C.ink : C.faint }}>
                                                {v > 0 ? baht(v) : '–'}
                                            </span>
                                        ))}
                                        <span className="text-right text-2xl font-bold tabular-nums">
                                            {baht((order.top || 0) + (order.tod || 0) + (order.bot || 0))}
                                        </span>
                                    </div>
                                ))}
                                <div
                                    className="grid grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr] items-center px-6 py-4 text-2xl font-bold tabular-nums"
                                    style={{ backgroundColor: C.soft, borderTop: `2px solid ${C.line}` }}
                                >
                                    <span>รวม</span>
                                    <span className="text-center">{baht(categoryBreakdown.top)}</span>
                                    <span className="text-center">{baht(categoryBreakdown.tod)}</span>
                                    <span className="text-center">{baht(categoryBreakdown.bot)}</span>
                                    <span className="text-right" style={{ color: C.brand }}>{baht(selectedUser?.sum)}</span>
                                </div>
                            </div>
                        </div>

                        {/* Thanks */}
                        <div className="px-12 pt-10 pb-12 text-center">
                            <p className="text-2xl font-bold" style={{ color: C.brand }}>ขอบคุณที่อุดหนุนค่ะ</p>
                            <p className="mt-1 text-xl" style={{ color: C.muted }}>ขอให้โชคดี ถูกรางวัลงวดนี้นะคะ</p>
                        </div>
                    </div>
                </FitToWidth>
            </div>
        </div>
    );
};
