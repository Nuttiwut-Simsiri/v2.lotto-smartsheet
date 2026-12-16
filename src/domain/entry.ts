// Checks on a new order before it is added (both entry modals).
//
// Fixes from docs/audit/BUSINESS_LOGIC_MAP.md §8:
//   B1 a cleared or zero price cannot be added
//   B2 an empty number cannot be added
//   B3 the number must be 2 or 3 digits (leading zeros allowed)
//   B7 2-digit numbers have no โต๊ด (owner, 2026-12-16: only 2 บน and 2 ล่าง
//      are sold), so a type that includes โต๊ด is refused for them
import type { NewOrder } from "@/types/order";

export type EntryError = "name" | "number" | "tod2digit" | "price";

export const ENTRY_ERROR_TEXT: Readonly<Record<EntryError, string>> = Object.freeze({
  name: "กรุณาใส่ชื่อลูกค้า",
  number: "เลขต้องเป็นตัวเลข 2 หรือ 3 หลัก",
  tod2digit: "เลข 2 ตัวไม่มีโต๊ด เลือกบนหรือล่าง",
  price: "จำนวนเงินต้องมากกว่า 0",
});

const VALID_NUMBER = /^\d{2,3}$/;

export const isValidNumber = (number: string): boolean => VALID_NUMBER.test(number);

/** True if the bet type sells โต๊ด (plain or ชุด). */
export const typeIncludesTod = (setType: string): boolean => setType.includes("โต๊ด");

/** The first problem with a new order, or null if it can be added. */
export function validateNewOrder(order: Pick<NewOrder, "name" | "number" | "price" | "setType">): EntryError | null {
  if (typeof order.name !== "string" || order.name.trim() === "") return "name";
  if (!isValidNumber(order.number ?? "")) return "number";
  if (order.number.length === 2 && typeIncludesTod(order.setType ?? "")) return "tod2digit";
  if (!(typeof order.price === "number" && Number.isFinite(order.price) && order.price > 0)) return "price";
  return null;
}

// ---------------------------------------------------------------------------
// Entry form (Milestone 4). Owner's decisions, 2026-12-17: an on-screen
// number pad, the bet type as 6 buttons plus a "ชุด (กลับเลข)" switch (the
// same 12 types as before), and quick amounts 5 10 20 50 100.

/** The 6 type buttons, in display order. */
export const BASE_TYPES = ["บน", "โต๊ด", "ล่าง", "บน+ล่าง", "บน+โต๊ด", "บน+ล่าง+โต๊ด"] as const;
export type BaseType = (typeof BASE_TYPES)[number];

export const QUICK_AMOUNTS: readonly number[] = Object.freeze([5, 10, 20, 50, 100]);

/** Longest number and price the pad accepts. */
export const MAX_NUMBER_DIGITS = 3;
export const MAX_PRICE_DIGITS = 6;

/** The stored type string for a button and the ชุด switch, e.g. ("บน+ล่าง", true) → "ชุด (บน+ล่าง)". */
export function composeSetType(base: BaseType, permute: boolean): string {
  return permute ? `ชุด (${base})` : base;
}

/**
 * The button and switch for a stored type string. An empty or unknown type
 * is entered as "บน" (calculatePreviewOrders treats it so).
 */
export function splitSetType(setType: string | undefined): { base: BaseType; permute: boolean } {
  const raw = setType ?? "";
  const match = /^ชุด \((.+)\)$/.exec(raw);
  const inner = match ? match[1] : raw;
  const base = (BASE_TYPES as readonly string[]).includes(inner) ? (inner as BaseType) : "บน";
  return { base, permute: !!match };
}

export type PadKey = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "back" | "clear";

/** The number field after a key press: digits only, at most 3, leading zeros kept. */
export function pressNumberKey(value: string, key: PadKey): string {
  if (key === "clear") return "";
  if (key === "back") return value.slice(0, -1);
  return value.length >= MAX_NUMBER_DIGITS ? value : value + key;
}

/** The price after a key press: a whole number of baht, at most 6 digits; 0 means empty. */
export function pressPriceKey(price: number, key: PadKey): number {
  const digits = price > 0 ? String(Math.trunc(price)) : "";
  if (key === "clear") return 0;
  if (key === "back") return Number(digits.slice(0, -1)) || 0;
  if (digits.length >= MAX_PRICE_DIGITS) return price;
  return Number(digits + key) || 0;
}

/** Text typed or pasted into the number field, cleaned the way the pad would. */
export function cleanNumberInput(text: string): string {
  return text.replace(/\D/g, "").slice(0, MAX_NUMBER_DIGITS);
}

/** Text typed or pasted into the price field, cleaned the way the pad would. */
export function cleanPriceInput(text: string): number {
  return Number(text.replace(/\D/g, "").slice(0, MAX_PRICE_DIGITS)) || 0;
}

// ---------------------------------------------------------------------------
// Editing the amounts of an existing order (Milestone 4)

export interface Amounts {
  top: number;
  tod: number;
  bot: number;
}

export type AmountsError = "amount" | "empty" | "tod2digit";

export const AMOUNTS_ERROR_TEXT: Readonly<Record<AmountsError, string>> = Object.freeze({
  amount: "จำนวนเงินต้องเป็นจำนวนเต็มบาท ไม่ติดลบ",
  empty: "ต้องมีอย่างน้อยหนึ่งช่องที่มากกว่า 0 (ถ้าจะลบ ใช้ปุ่มลบ)",
  tod2digit: "เลข 2 ตัวไม่มีโต๊ด",
});

/**
 * The first problem with new amounts for an order, or null.
 * A 2-digit number may keep a โต๊ด amount it already had (saved before the
 * rule existed) but cannot be given a new or larger one.
 */
export function validateAmounts(number: string, next: Amounts, current: Amounts): AmountsError | null {
  const values = [next.top, next.tod, next.bot];
  if (!values.every((v) => Number.isInteger(v) && v >= 0)) return "amount";
  if (values.every((v) => v === 0)) return "empty";
  if (number.length === 2 && next.tod > Math.max(0, current.tod)) return "tod2digit";
  return null;
}
