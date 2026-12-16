// Fixed payout rates (อัตราจ่าย), baht paid per 1 baht bet.
//
// Decided by the owner on 2026-12-16: rates are fixed and no longer editable.
// Values are the ones that were in use on the owner's rates page at that time.
// Kept as strings in the existing `Rewards` shape so the prize code
// (src/domain/prize.ts) reads them exactly as it read the old editable values.
import type { Rewards } from "@/types/rewards";

export const PAYOUT_RATES: Readonly<Rewards> = Object.freeze({
  /** 3 ตัวบน */
  topThreeDigit: "550",
  /** 3 ตัวโต๊ด */
  todThreeDigit: "100",
  /** 3 ตัวล่าง */
  botThreeDigit: "120",
  /** 2 ตัวบน and 2 ตัวล่าง (one shared rate) */
  top2Digit: "70",
});
