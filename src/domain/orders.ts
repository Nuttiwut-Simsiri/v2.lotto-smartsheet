// Customer identity, order clean-up and per-customer totals.
//
// Owner's decision (2026-12-16): a customer is identified by NAME only. The
// same name entered again, from any screen, is the same customer, so every
// order of one name shares one colour, one total, one bill and one paid mark.
// Orders still carry `color` (display only) so stored data keeps its shape.
//
// Fixes from docs/audit/BUSINESS_LOGIC_MAP.md §8:
//   B1 a NaN or missing amount is stored as 0 (totals already counted it as 0)
//   B4 an order without a name belongs to the customer "ไม่ระบุชื่อ" and is
//      counted in totals (it used to be shown but left out of every total)
//   B5/B9 one name = one customer everywhere
import { nanoid } from "nanoid";
import { consolidateOrders } from "@/utils/lotteryUtils";
import type { Order, SummaryOrder } from "@/types/order";

export const UNNAMED_CUSTOMER = "ไม่ระบุชื่อ";
const FALLBACK_COLOR = "#fefefe";

/** The customer an order belongs to: its trimmed name, or UNNAMED_CUSTOMER. */
export function customerName(raw: unknown): string {
  const name = typeof raw === "string" ? raw.trim() : "";
  return name || UNNAMED_CUSTOMER;
}

/** A bet amount as a number. Anything that is not a finite number becomes 0. */
export function cleanAmount(raw: unknown): number {
  const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** Colour of an existing customer, or undefined if the name is new. */
export function customerColor(orders: readonly Order[], name: string): string | undefined {
  const key = customerName(name);
  return orders.find((o) => customerName(o.name) === key)?.color;
}

/**
 * Cleans a list of orders and puts it in table order:
 * - names trimmed (empty → UNNAMED_CUSTOMER), amounts cleaned, numbers trimmed;
 * - every order of a name gets the colour of that name's first order;
 * - the same number for the same customer is merged by adding amounts
 *   (first entry keeps its id and time);
 * - rows are sorted by entry time, then grouped by customer in order of each
 *   customer's first appearance in the input (same ordering as before).
 * Idempotent: normalizing a normalized list changes nothing.
 */
export function normalizeOrders(orders: readonly Order[]): Order[] {
  const colorByName = new Map<string, string>();
  const cleaned = orders.map((o): Order => {
    const name = customerName(o.name);
    if (!colorByName.has(name)) colorByName.set(name, o.color || FALLBACK_COLOR);
    return {
      ...o,
      name,
      number: typeof o.number === "string" ? o.number.trim() : String(o.number ?? ""),
      top: cleanAmount(o.top),
      tod: cleanAmount(o.tod),
      bot: cleanAmount(o.bot),
      sum: cleanAmount(o.sum),
      color: colorByName.get(name)!,
    };
  });

  const merged = consolidateOrders(cleaned);
  const position = new Map<string, number>();
  for (const o of merged) if (!position.has(o.name)) position.set(o.name, position.size);

  return merged
    .sort((a, b) => a.tm - b.tm)
    .sort((a, b) => position.get(a.name)! - position.get(b.name)!);
}

/** One entry per customer (first order of each name), in table order. */
export function customersOf(orders: readonly Order[]): Order[] {
  const seen = new Map<string, Order>();
  for (const o of orders) if (o.name && !seen.has(o.name)) seen.set(o.name, o);
  return [...seen.values()];
}

export interface Summary {
  /** The input orders with `sum` set on each customer's last row and 0 elsewhere. */
  orders: Order[];
  summaryOrders: SummaryOrder[];
  /** Names in `paid` that still have orders. */
  paidCustomers: string[];
  total: number;
  currentAmount: number;
}

/**
 * Per-customer totals for a normalized order list.
 * Paid status is kept by customer name. A summary row keeps its id from
 * `previous` when the customer already had one (the UI uses it as a key).
 */
export function summarizeOrders(
  orders: readonly Order[],
  paid: readonly string[],
  previous: readonly SummaryOrder[] = [],
  newId: () => string = nanoid,
): Summary {
  const groups = new Map<string, Order[]>();
  for (const order of orders) {
    const group = groups.get(order.name);
    if (group) group.push(order);
    else groups.set(order.name, [order]);
  }

  const paidSet = new Set(paid);
  let total = 0;
  let currentAmount = 0;
  const summaryOrders: SummaryOrder[] = [];
  const sumByName = new Map<string, number>();

  for (const [name, group] of groups) {
    let top = 0, tod = 0, bot = 0;
    for (const o of group) {
      top += cleanAmount(o.top);
      tod += cleanAmount(o.tod);
      bot += cleanAmount(o.bot);
    }
    const sum = top + tod + bot;
    const isPaid = paidSet.has(name);
    total += sum;
    if (isPaid) currentAmount += sum;
    sumByName.set(name, sum);
    summaryOrders.push({
      id: previous.find((s) => s.name === name)?.id ?? newId(),
      name,
      color: group[0].color,
      number: group.map((o) => o.number).join(" "),
      top,
      tod,
      bot,
      sum,
      isPaid,
    });
  }

  const withSums = orders.map((order) => {
    const group = groups.get(order.name)!;
    if (group[group.length - 1] === order) return { ...order, sum: sumByName.get(order.name) ?? 0 };
    return order.sum === 0 ? order : { ...order, sum: 0 };
  });

  return {
    orders: withSums,
    summaryOrders,
    paidCustomers: [...paidSet].filter((name) => groups.has(name)),
    total,
    currentAmount,
  };
}

/**
 * Paid marks after customers are merged (rename onto an existing name, or old
 * data that had one name under several colours): a merged customer counts as
 * paid only if every part of it was paid.
 */
export function mergePaidMarks(
  parts: ReadonlyArray<{ name: string; isPaid: boolean }>,
): string[] {
  const state = new Map<string, boolean>();
  for (const p of parts) {
    const name = customerName(p.name);
    state.set(name, (state.get(name) ?? true) && p.isPaid);
  }
  return [...state].filter(([, isPaid]) => isPaid).map(([name]) => name);
}
