// What the half-pay lists mean, for showing on screen (Milestone 6). The
// prize rules (prize.ts) are unchanged: every number in either list, and every
// re-ordering of its digits (เลขกลับ), is paid at half the rate; the two lists
// are used together for every bet type.
import { nPermute } from "@/utils/lotteryUtils";

export interface HalfPayPreview {
  /** Numbers as typed (2 or 3 digits), without repeats. */
  listed: string[];
  /** Every number that will be paid at half rate: the listed ones and their เลขกลับ. */
  numbers: string[];
  /** Entries that are not a 2- or 3-digit number; they never match an order. */
  invalid: string[];
}

export function halfPayPreview(...lists: string[]): HalfPayPreview {
  const tokens = lists.flatMap((text) => text.split(/\s+/)).filter(Boolean);
  const listed = [...new Set(tokens.filter((t) => /^\d{2,3}$/.test(t)))];
  const invalid = [...new Set(tokens.filter((t) => !/^\d{2,3}$/.test(t)))];
  const numbers = [...new Set(listed.flatMap((n) => nPermute([...n])))];
  return { listed, numbers, invalid };
}
