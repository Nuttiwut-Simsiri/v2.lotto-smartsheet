"use client"
import { useRef, useState } from "react";
import { useClientStore } from "@/hooks/useClientStore";
import { useRewardnHPStore } from "@/hooks/useRewardStore";
import { NumberPad } from "@/components/entry/NumberPad";
import { cleanResult, FIRST_PRIZE_DIGITS } from "@/domain/results";
import type { PadKey } from "@/domain/entry";
import { ResultsBoard, RESULT_LABEL, RESULT_LENGTH, RESULT_ORDER, type ResultField } from "./ResultsBoard";

const STORE_KEY: Record<Exclude<ResultField, "firstPrize">, string> = {
    bot3digit1: "bot3digit1",
    bot3digit2: "bot3digit2",
    bot2digit: "bot2digit",
};

/**
 * Typing the draw results (Milestone 6): tap a number on the board and use the
 * on-screen pad (owner's choice); a full field moves on to the next one. A
 * hardware keyboard and paste also work. 3 ตัวบน and 2 ตัวบน are filled from
 * รางวัลที่ 1 by the store.
 */
export function ResultsEntry() {
    const firstPrize = useClientStore(useRewardnHPStore, (s) => s.firstPrize) ?? "";
    const top3digit = useClientStore(useRewardnHPStore, (s) => s.topThreeDigit) ?? "";
    const top2digit = useClientStore(useRewardnHPStore, (s) => s.topTwoDigit) ?? "";
    const bot3digit1 = useClientStore(useRewardnHPStore, (s) => s.botThreeDigit1) ?? "";
    const bot3digit2 = useClientStore(useRewardnHPStore, (s) => s.botThreeDigit2) ?? "";
    const bot2digit = useClientStore(useRewardnHPStore, (s) => s.botTwoDigit) ?? "";
    const setFirstPrize = useRewardnHPStore((s) => s.setFirstPrize);
    const setRewardDigit = useRewardnHPStore((s) => s.setRewardDigit);

    const [active, setActive] = useState<ResultField | null>(null);
    // Right after a field is selected, the first digit starts it over (a full
    // field could not be typed into otherwise).
    const [fresh, setFresh] = useState(false);
    const inputs = useRef(new Map<ResultField, HTMLInputElement>());
    const padRef = useRef<HTMLDivElement>(null);

    const values: Record<ResultField, string> = { firstPrize, bot3digit1, bot3digit2, bot2digit };

    const write = (field: ResultField, text: string) => {
        if (field === "firstPrize") setFirstPrize(text);
        else setRewardDigit(cleanResult(text, RESULT_LENGTH[field]), STORE_KEY[field]);
    };

    const focus = (field: ResultField | null) => {
        setActive(field);
        setFresh(true);
        if (field) inputs.current.get(field)?.focus({ preventScroll: true });
        else (document.activeElement as HTMLElement | null)?.blur();
    };

    const next = (field: ResultField) => RESULT_ORDER[RESULT_ORDER.indexOf(field) + 1] ?? null;

    /** After a field is filled, move on (the last field stays selected). */
    const typed = (field: ResultField, before: string, after: string) => {
        write(field, after);
        const full = RESULT_LENGTH[field];
        if (before.length < full && after.length === full && next(field)) focus(next(field));
    };

    const onKey = (key: PadKey) => {
        if (!active) return;
        const before = fresh ? "" : values[active];
        setFresh(false);
        if (key === "clear") return write(active, "");
        if (key === "back") return write(active, values[active].slice(0, -1));
        if (before.length >= RESULT_LENGTH[active]) return;
        typed(active, before, before + key);
    };

    const onFocus = (field: ResultField) => {
        if (field !== active) setFresh(true);
        setActive(field);
        requestAnimationFrame(() => padRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    };

    const partialFirst = firstPrize.length > 0 && firstPrize.length < FIRST_PRIZE_DIGITS;

    return (
        <div className="space-y-3">
            <ResultsBoard
                results={{ firstPrize, top3digit, top2digit, bot3digit1, bot3digit2, bot2digit }}
                editing={{
                    active,
                    onFocus,
                    onChange: (field, text) => typed(field, values[field], cleanResult(text, RESULT_LENGTH[field])),
                    inputRef: (field, el) => { if (el) inputs.current.set(field, el); else inputs.current.delete(field); },
                }}
            />

            {partialFirst && (
                <p role="status" className="rounded-xl bg-warning/10 px-3 py-2 text-sm text-warning">
                    กรอกรางวัลที่ 1 ให้ครบ 6 หลัก จึงจะตรวจ 3 ตัวบน และ 2 ตัวบน ได้
                </p>
            )}

            {active ? (
                <div ref={padRef} className="glass-card space-y-2 p-3">
                    <div className="flex items-center justify-between gap-2">
                        <p className="min-w-0 truncate text-sm text-ink-2">
                            กำลังกรอก <span className="font-bold text-ink">{RESULT_LABEL[active]}</span>
                        </p>
                        <div className="flex shrink-0 gap-1">
                            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => write(active, "")}
                                className="min-h-11 rounded-lg px-3 text-sm font-medium text-ink-2 hover:bg-surface-2">
                                ล้างช่องนี้
                            </button>
                            <button type="button" onClick={() => focus(null)}
                                className="min-h-11 rounded-lg px-3 text-sm font-semibold text-accent hover:bg-surface-2">
                                เสร็จ
                            </button>
                        </div>
                    </div>
                    <NumberPad
                        onKey={onKey}
                        submit={next(active) ? "ถัดไป" : "เสร็จ"}
                        onSubmit={() => focus(next(active))}
                    />
                </div>
            ) : (
                <p className="px-1 text-sm text-ink-3">แตะที่ตัวเลขเพื่อกรอกหรือแก้ผลรางวัล</p>
            )}
        </div>
    );
}
