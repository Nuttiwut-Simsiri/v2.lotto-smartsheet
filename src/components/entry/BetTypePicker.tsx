"use client"
import { BASE_TYPES, composeSetType, splitSetType, typeIncludesTod } from "@/domain/entry";
import { cx } from "@/components/ui/cx";

interface BetTypePickerProps {
    setType: string;
    /** Digits typed so far: โต๊ด buttons are off for a 2-digit number. */
    numberLength: number;
    onChange: (setType: string) => void;
}

/** 6 type buttons + the "ชุด (กลับเลข)" switch = the 12 types (owner's decision 2026-12-17). */
export function BetTypePicker({ setType, numberLength, onChange }: BetTypePickerProps) {
    const { base, permute } = splitSetType(setType);
    const twoDigits = numberLength === 2;

    return (
        <fieldset className="space-y-2">
            <legend className="sr-only">ประเภท</legend>
            <div className="grid grid-cols-3 gap-2">
                {BASE_TYPES.map((t) => {
                    const off = twoDigits && typeIncludesTod(t);
                    const selected = t === base;
                    return (
                        <button
                            key={t}
                            type="button"
                            aria-pressed={selected}
                            disabled={off}
                            onClick={() => onChange(composeSetType(t, permute))}
                            className={cx(
                                "min-h-11 whitespace-nowrap rounded-xl border px-1 text-sm font-semibold transition-colors",
                                selected
                                    ? "border-accent bg-accent-solid text-on-solid"
                                    : "border-line bg-surface-2 text-ink-2 hover:border-line-strong hover:text-ink",
                                off && "cursor-not-allowed opacity-35",
                            )}
                        >
                            {t}
                        </button>
                    );
                })}
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={permute}
                onClick={() => onChange(composeSetType(base, !permute))}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-3 text-left"
            >
                <span className="text-sm font-semibold text-ink sm:text-base">
                    ชุด (กลับเลข)
                </span>
                <span aria-hidden className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors", permute ? "bg-accent-solid" : "bg-surface-3 border border-line-strong")}>
                    <span className={cx("absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-white shadow transition-all", permute ? "left-6" : "left-1")} />
                </span>
            </button>
        </fieldset>
    );
}
