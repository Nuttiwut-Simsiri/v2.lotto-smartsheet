"use client"
import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { firstPrizePlaces } from "@/domain/results";

/** The fields a person types (3 ตัวบน and 2 ตัวบน come from รางวัลที่ 1). */
export type ResultField = "firstPrize" | "bot3digit1" | "bot3digit2" | "bot2digit";
export const RESULT_ORDER: ResultField[] = ["firstPrize", "bot3digit1", "bot3digit2", "bot2digit"];
export const RESULT_LENGTH: Record<ResultField, number> = { firstPrize: 6, bot3digit1: 3, bot3digit2: 3, bot2digit: 2 };
export const RESULT_LABEL: Record<ResultField, string> = {
    firstPrize: "รางวัลที่ 1",
    bot3digit1: "3 ตัวล่าง ชุดที่ 1",
    bot3digit2: "3 ตัวล่าง ชุดที่ 2",
    bot2digit: "2 ตัวล่าง",
};

export interface BoardResults {
    firstPrize?: string;
    top3digit?: string;
    top2digit?: string;
    bot3digit1?: string;
    bot3digit2?: string;
    bot2digit?: string;
}

export interface BoardEditing {
    active: ResultField | null;
    onFocus: (field: ResultField) => void;
    onChange: (field: ResultField, text: string) => void;
    inputRef: (field: ResultField, el: HTMLInputElement | null) => void;
}

interface ResultsBoardProps {
    results: BoardResults;
    /** Makes the numbers typeable (the /payment page); without it the board is read-only. */
    editing?: BoardEditing;
    compact?: boolean;
}

/**
 * Draw results (owner's mock-up of the official draw, 2026-12-17, adapted):
 * row 1 "บน": รางวัลที่ 1 with its last three digits marked, and the 3 ตัวบน
 * and 2 ตัวบน taken from it; row 2 "ล่าง": 3 ตัวล่าง (เลขท้าย 3 ตัว) ×2 and
 * 2 ตัวล่าง (เลขท้าย 2 ตัว). The four numbers prizes are paid on are the
 * largest on the board.
 */
export function ResultsBoard({ results, editing, compact = false }: ResultsBoardProps) {
    const places = firstPrizePlaces(results);
    const top3 = results.top3digit ?? "";
    const top2 = results.top2digit ?? "";

    return (
        <div className={cx("space-y-3", compact && "space-y-2")}>
            {/* Row 1: บน, taken from รางวัลที่ 1 */}
            <section aria-label="บน (จากรางวัลที่ 1)" className="glass-card overflow-hidden">
                <Head title="บน" note="ตรวจจากเลขท้ายของรางวัลที่ 1" compact={compact} />
                <div className={cx("space-y-2 px-3 sm:px-4", compact ? "py-2" : "py-3")}>
                    <div className="flex items-center gap-2 sm:gap-3">
                        <span className={cx("shrink-0 font-semibold text-ink-3", compact ? "text-[10px]" : "text-xs")}>รางวัลที่ 1</span>
                        <div className="min-w-0 flex-1">
                            <Slot field="firstPrize" value={results.firstPrize ?? ""} editing={editing}>
                                <div className={cx("grid grid-cols-6 justify-items-center", compact ? "gap-1 py-0.5" : "gap-1 p-1 sm:gap-2")}>
                                    {places.map((d, i) => (
                                        <Ball key={i} digit={d} lead={i < 3} compact={compact} />
                                    ))}
                                </div>
                            </Slot>
                        </div>
                    </div>
                    <div className={cx("grid grid-cols-2", compact ? "gap-1" : "gap-2")}>
                        <Tile label="3 ตัวบน" compact={compact}><Digits value={top3} length={3} compact={compact} tone="accent" /></Tile>
                        <Tile label="2 ตัวบน" compact={compact}><Digits value={top2} length={2} compact={compact} tone="accent" /></Tile>
                    </div>
                </div>
            </section>

            {/* Row 2: ล่าง (เลขท้าย 3 ตัว ×2 and เลขท้าย 2 ตัว; no เลขหน้า) */}
            <section aria-label="ล่าง" className="glass-card overflow-hidden">
                <Head title="ล่าง" note="เลขท้าย 3 ตัว และเลขท้าย 2 ตัว" compact={compact} />
                <div className={cx("grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] px-3 sm:px-4", compact ? "gap-1 py-2" : "gap-2 py-3")}>
                    <Tile label="3 ตัวล่าง" compact={compact}>
                        <div className="flex items-center justify-around gap-1">
                            <Slot field="bot3digit1" value={results.bot3digit1 ?? ""} editing={editing}>
                                <Digits value={results.bot3digit1 ?? ""} length={3} compact={compact} />
                            </Slot>
                            <span aria-hidden className="h-7 w-px shrink-0 bg-line-strong" />
                            <Slot field="bot3digit2" value={results.bot3digit2 ?? ""} editing={editing}>
                                <Digits value={results.bot3digit2 ?? ""} length={3} compact={compact} />
                            </Slot>
                        </div>
                    </Tile>
                    <Tile label="2 ตัวล่าง" compact={compact}>
                        <Slot field="bot2digit" value={results.bot2digit ?? ""} editing={editing}>
                            <Digits value={results.bot2digit ?? ""} length={2} compact={compact} />
                        </Slot>
                    </Tile>
                </div>
            </section>
        </div>
    );
}

/** One of the four numbers prizes are paid on. */
function Tile({ label, compact, children }: { label: string; compact: boolean; children: ReactNode }) {
    return (
        <div className={cx("rounded-xl bg-surface-2 text-center", compact ? "px-1 py-1" : "px-1 py-1.5")}>
            <div className={cx("font-semibold text-ink-3", compact ? "text-[10px]" : "text-xs")}>{label}</div>
            {children}
        </div>
    );
}

function Head({ title, note, compact }: { title: string; note: string; compact: boolean }) {
    return (
        <header className={cx("results-head text-center", compact ? "px-2 py-1" : "px-3 py-1.5")}>
            <h3 className={cx("font-bold leading-tight", compact ? "text-sm" : "text-base")}>{title}</h3>
            {!compact && <p className="text-xs leading-tight opacity-80">{note}</p>}
        </header>
    );
}

/** A typeable area: an invisible input over the digits, so taps, a hardware keyboard and paste all work. */
function Slot({ field, value, editing, children }: { field: ResultField; value: string; editing?: BoardEditing; children: ReactNode }) {
    if (!editing) return <>{children}</>;
    const active = editing.active === field;
    return (
        <div className={cx("relative rounded-xl transition-colors", active ? "bg-accent/10 ring-2 ring-accent" : "hover:bg-surface-2")}>
            {children}
            <input
                ref={(el) => editing.inputRef(field, el)}
                aria-label={`${RESULT_LABEL[field]} (${RESULT_LENGTH[field]} หลัก)`}
                inputMode="none"
                autoComplete="off"
                value={value}
                onFocus={(e) => { e.currentTarget.select(); editing.onFocus(field); }}
                onClick={() => editing.onFocus(field)}
                onChange={(e) => editing.onChange(field, e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
        </div>
    );
}

function Ball({ digit, lead, compact }: { digit: string | null; lead: boolean; compact: boolean }) {
    return (
        <span
            className={cx(
                "flex aspect-square w-full items-center justify-center rounded-full font-mono font-bold",
                compact ? "max-w-7 text-sm" : "max-w-12 text-xl sm:text-2xl",
                digit === null ? "border-2 border-dashed border-line-strong" : "result-ball",
                digit !== null && lead && "opacity-45",
                digit !== null && !lead && "ring-2 ring-accent ring-offset-1 ring-offset-surface",
            )}
        >
            {digit ?? ""}
        </span>
    );
}

function Digits({ value, length, compact, tone }: { value: string; length: number; compact: boolean; tone?: "accent" }) {
    const chars = Array.from({ length }, (_, i) => value[i] ?? null);
    return (
        <span className={cx(
            "flex justify-center font-mono font-bold tracking-[0.15em] sm:tracking-[0.25em]",
            compact ? "px-1 text-base" : "px-1.5 py-0.5 text-3xl sm:text-4xl",
        )}>
            {chars.map((c, i) => (
                <span key={i} className={c === null ? "text-ink-4" : tone === "accent" ? "text-accent" : "text-ink"}>{c ?? "–"}</span>
            ))}
        </span>
    );
}
