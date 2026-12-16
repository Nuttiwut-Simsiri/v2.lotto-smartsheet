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
