// Draw results as the official draw shows them (Milestone 6, owner's decisions
// 2026-12-17): row 1 is รางวัลที่ 1 (6 digits), from which 3 ตัวบน (its last 3
// digits) and 2 ตัวบน (its last 2 digits) are taken; row 2 is เลขท้าย 3 ตัว ×2
// (the existing 3 ตัวล่าง results) and เลขท้าย 2 ตัว (2 ตัวล่าง). No เลขหน้า.
// The prize rules in prize.ts are unchanged and still read top3digit, top2digit,
// bot3digit1, bot3digit2 and bot2digit.

export const FIRST_PRIZE_DIGITS = 6;

/** Text typed or pasted into a result field: digits only, at most `length`. */
export function cleanResult(text: string, length: number): string {
  return text.replace(/\D/g, "").slice(0, length);
}

/**
 * 3 ตัวบน and 2 ตัวบน taken from รางวัลที่ 1. Until all 6 digits are entered
 * both are empty, so nothing wins on a half-typed number.
 */
export function topResultsFrom(firstPrize: string): { top3digit: string; top2digit: string } {
  const digits = cleanResult(firstPrize, FIRST_PRIZE_DIGITS);
  if (digits.length < FIRST_PRIZE_DIGITS) return { top3digit: "", top2digit: "" };
  return { top3digit: digits.slice(-3), top2digit: digits.slice(-2) };
}

/**
 * The 6 places of รางวัลที่ 1 for display; null where unknown. A round saved
 * before Milestone 6 has only 3 ตัวบน (and 2 ตัวบน): its last digits are shown
 * and the rest stay unknown. A stored first prize that does not end with the
 * stored 3 ตัวบน (e.g. changed by an older version on another device) is not
 * shown, because 3 ตัวบน is what the prizes were worked out from.
 */
export function firstPrizePlaces(results: { firstPrize?: string; top3digit?: string; top2digit?: string }): (string | null)[] {
  const first = cleanResult(results.firstPrize ?? "", FIRST_PRIZE_DIGITS);
  const top3 = results.top3digit ?? "";
  const top2 = results.top2digit ?? "";
  if (first.length === FIRST_PRIZE_DIGITS && top3 && first.endsWith(top3) && first.endsWith(top2)) return [...first];
  if (first.length > 0 && first.length < FIRST_PRIZE_DIGITS && !top3 && !top2) {
    // being typed: fill from the left
    return Array.from({ length: FIRST_PRIZE_DIGITS }, (_, i) => first[i] ?? null);
  }
  const tail = top3 || top2;
  return Array.from({ length: FIRST_PRIZE_DIGITS }, (_, i) => {
    const j = i - (FIRST_PRIZE_DIGITS - tail.length);
    return j >= 0 ? tail[j] : null;
  });
}

/** True when at least one result has been entered. */
export function hasAnyResult(results: { top2digit?: string; bot2digit?: string; top3digit?: string; bot3digit1?: string; bot3digit2?: string }): boolean {
  return [results.top2digit, results.bot2digit, results.top3digit, results.bot3digit1, results.bot3digit2].some((v) => !!v);
}
