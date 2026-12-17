import { FitToWidth } from "@/components/ui/FitToWidth";
import { CONGRATS_PAGE as P, congratsTier } from "./congratsTier";

interface CongratulationSlipProps {
    selectedUser: any;
    shareRef: React.RefObject<HTMLDivElement | null>;
}

// Shared as an image, so the colours are fixed (not the app theme). Kept safe
// for html-to-image on iPad: no box-shadow, blur, text-shadow, gradient text or
// letter-spacing on Thai text (each has broken the image before). The pattern is
// plain SVG lines and the shadow is a stack of see-through shapes.
const SERIF = "Georgia, 'Times New Roman', serif";
const THANKS = "ขอบคุณที่ไว้วางใจและอุดหนุนกันเสมอนะคะ";
const CARD_W = 600;
const CARD_H = 372;

const baht = (n: number) => (n || 0).toLocaleString();

/** " (บน) 10 (โต๊ด) 20" → [["บน", "10"], ["โต๊ด", "20"]] (display only). */
const bets = (label: string): [string, string][] =>
    [...(label ?? "").matchAll(/\((บน|ล่าง|โต๊ด)\)\s*([\d,.]+)/g)].map((m) => [m[1], m[2]]);

/** An engraved rosette: ellipses turned around one centre. */
function Rosette({ size, color, petals = 36, ratio = 0.42, width = 1 }: { size: number; color: string; petals?: number; ratio?: number; width?: number }) {
    const r = size / 2 - width;
    return (
        <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} aria-hidden style={{ display: "block" }}>
            <g fill="none" stroke={color} strokeWidth={width}>
                {Array.from({ length: petals }, (_, i) => (
                    <ellipse key={i} rx={r} ry={r * ratio} transform={`rotate(${(180 / petals) * i})`} />
                ))}
                <circle r={r} />
                <circle r={r * 0.62} />
                <circle r={r * ratio} />
            </g>
        </svg>
    );
}

function Diamond({ color, size = 9 }: { color: string; size?: number }) {
    return <div aria-hidden style={{ width: size, height: size, backgroundColor: color, transform: "rotate(45deg)" }} />;
}

function Ornament({ color, width = 110 }: { color: string; width?: number }) {
    return (
        <div className="flex items-center justify-center gap-4" aria-hidden>
            <div style={{ width, height: 1, backgroundColor: color }} />
            <Diamond color={color} />
            <div style={{ width, height: 1, backgroundColor: color }} />
        </div>
    );
}

/** A soft shadow made of see-through layers (box-shadow is not used, see above). */
function SoftShadow({ radius }: { radius: number }) {
    return (
        <>
            {[1, 2, 3, 4, 5, 6].map((k) => (
                <div
                    key={k}
                    aria-hidden
                    className="absolute"
                    style={{ left: -k * 2, right: -k * 2, top: 6 + k * 2, bottom: -(6 + k * 4), borderRadius: radius + k * 3, backgroundColor: "rgba(80, 30, 25, 0.05)" }}
                />
            ))}
        </>
    );
}

/** A winner's congratulation card (redesigned 2026-12-17; card finish by prize, see congratsTier). */
export const CongratulationSlip = ({ selectedUser, shareRef }: CongratulationSlipProps) => {
    const formattedDate = new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
    const details: any[] = selectedUser?.details ?? [];
    const t = congratsTier(selectedUser?.rewardPrice ?? 0);
    const c = t.card;

    return (
        <div className="bg-zinc-100 font-sans p-4">
            {/* the preview is scaled to fit; the shared image is always 760 px wide */}
            <FitToWidth width={760}>
                <div
                    ref={shareRef}
                    data-tier={t.level}
                    style={{ width: '760px', minWidth: '760px', backgroundColor: P.background, backgroundImage: P.gradient, color: P.ink }}
                    className="relative flex-shrink-0 overflow-hidden"
                >
                    <div className="relative overflow-hidden">
                        {/* engraved watermark and a fine frame with corner gems */}
                        <div className="pointer-events-none absolute" style={{ left: 380 - 330, top: -250 }}>
                            <Rosette size={660} color={P.watermark} petals={48} />
                        </div>
                        <div className="pointer-events-none absolute" style={{ right: -170, bottom: -60 }}>
                            <Rosette size={420} color={P.watermark} petals={36} ratio={0.5} />
                        </div>
                        <div className="pointer-events-none absolute" style={{ inset: 22, border: `1px solid ${P.line}` }} />
                        {[{ left: 17, top: 17 }, { right: 17, top: 17 }, { left: 17, bottom: 17 }, { right: 17, bottom: 17 }].map((at, i) => (
                            <div key={i} className="pointer-events-none absolute" style={at}>
                                <Diamond color={P.maroon} size={10} />
                            </div>
                        ))}

                        <div className="relative px-20 pt-16 pb-14 text-center">
                            {/* Heading */}
                            <Ornament color={P.maroon} />
                            <p className="mt-5 text-2xl" style={{ color: P.maroon, fontFamily: SERIF, letterSpacing: "0.3em" }}>
                                {t.kicker}
                            </p>
                            <h2 className="mt-3 text-[2.75rem] font-bold leading-tight" style={{ color: P.maroon }}>
                                {t.headline}
                            </h2>

                            {/* Prize card */}
                            <div className="relative mx-auto mt-10" style={{ width: CARD_W, height: CARD_H }}>
                                <SoftShadow radius={28} />
                                <div
                                    className="absolute inset-0 overflow-hidden rounded-[28px] text-left"
                                    style={{ backgroundImage: c.finish, backgroundColor: c.edge, border: `1px solid ${c.edge}` }}
                                >
                                    <div className="pointer-events-none absolute" style={{ left: 300, top: -110 }}>
                                        <Rosette size={500} color={c.engraving} petals={42} />
                                    </div>
                                    <div className="pointer-events-none absolute rounded-[20px]" style={{ inset: 12, border: `1px solid ${c.engraving}` }} />
                                    <div className="absolute inset-0 flex flex-col justify-between p-10">
                                        <div className="flex items-start justify-between">
                                            <p className="text-xl" style={{ color: c.ink, fontFamily: SERIF, letterSpacing: "0.25em" }}>{t.kicker}</p>
                                            <div style={{ marginTop: 6 }}><Diamond color={c.ink} size={14} /></div>
                                        </div>
                                        <div>
                                            <p className="text-2xl" style={{ color: c.soft }}>เงินรางวัลรวม</p>
                                            <p className="font-bold leading-none" style={{ color: c.ink }}>
                                                <span className="text-[5.75rem] tabular-nums">{baht(selectedUser?.rewardPrice)}</span>
                                                <span className="ml-3 text-4xl">บาท</span>
                                            </p>
                                        </div>
                                        <div className="flex items-end justify-between gap-6">
                                            <p className="min-w-0 truncate text-[2.25rem] font-bold leading-tight" style={{ color: c.ink }}>คุณ{selectedUser?.name}</p>
                                            <p className="shrink-0 text-lg" style={{ color: c.soft }}>{formattedDate}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Winning numbers */}
                            <div className="mt-14 text-left">
                                <p className="mb-3 text-center text-xl" style={{ color: P.muted }}>เลขที่ถูกรางวัล</p>
                                <div style={{ borderTop: `1px solid ${P.line}` }}>
                                    {details.map((d: any, i: number) => (
                                        <div key={d.id ?? i} className="flex items-center gap-6 py-5" style={{ borderBottom: `1px solid ${P.line}` }}>
                                            <span
                                                className="shrink-0 rounded-2xl px-5 py-1 font-mono text-[2.75rem] font-bold leading-tight"
                                                style={{ color: P.maroon, border: `2px solid ${P.maroon}`, backgroundColor: "rgba(255, 255, 255, 0.6)" }}
                                            >
                                                {d.number}
                                            </span>
                                            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                                                {bets(d.buyAmountLabel).map(([kind, amount], k) => (
                                                    <span key={k} className="rounded-full px-4 py-1 text-xl" style={{ border: `1px solid ${P.line}`, color: P.ink, backgroundColor: "rgba(255, 255, 255, 0.6)" }}>
                                                        {kind} {amount}
                                                    </span>
                                                ))}
                                                {d.halfPayRate && (
                                                    <span className="rounded-full px-4 py-1 text-xl" style={{ color: P.muted, border: `1px dashed ${P.line}` }}>
                                                        จ่ายครึ่ง
                                                    </span>
                                                )}
                                            </div>
                                            <span className="shrink-0 text-right text-[2.25rem] font-bold tabular-nums" style={{ color: P.ink }}>
                                                {baht(d.rewardPrice)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Thanks */}
                            <div className="mt-12 space-y-3">
                                <p className="text-[1.75rem] font-bold" style={{ color: P.maroon }}>{THANKS}</p>
                                <p className="text-2xl leading-relaxed" style={{ color: P.muted }}>
                                    {t.cheer[0]}
                                    <br />
                                    {t.cheer[1]}
                                </p>
                            </div>
                            <div className="mt-8"><Ornament color={P.maroon} width={70} /></div>
                        </div>
                    </div>

                    {/* See you next round */}
                    <div className="relative" style={{ backgroundImage: P.bar, backgroundColor: P.maroon }}>
                        <div style={{ height: 2, backgroundColor: P.barGold }} />
                        <div className="flex items-center justify-center gap-5 px-10 py-6">
                            <Diamond color={P.barGold} />
                            <p className="text-[1.75rem] font-bold" style={{ color: P.barText }}>{t.callToAction}</p>
                            <Diamond color={P.barGold} />
                        </div>
                    </div>
                </div>
            </FitToWidth>
        </div>
    );
};
