// Purchase totals for a list of orders (home page summary and the entry
// sheet's pending list). Amounts are cleaned the same way as everywhere else.
import { cleanAmount, customerName } from "@/domain/orders";
import type { Order } from "@/types/order";

export interface OrderTotals {
  /** Rows (one row = one number for one customer). */
  entries: number;
  total: number;
  top: number;
  tod: number;
  bot: number;
  /** Money on 2-digit numbers. */
  twoDigit: number;
  /** Money on 3-digit numbers. (Malformed old numbers count only in `total`.) */
  threeDigit: number;
}

export function orderTotals(orders: readonly Pick<Order, "number" | "top" | "tod" | "bot">[]): OrderTotals {
  const t: OrderTotals = { entries: orders.length, total: 0, top: 0, tod: 0, bot: 0, twoDigit: 0, threeDigit: 0 };
  for (const o of orders) {
    const top = cleanAmount(o.top), tod = cleanAmount(o.tod), bot = cleanAmount(o.bot);
    const sum = top + tod + bot;
    t.top += top;
    t.tod += tod;
    t.bot += bot;
    t.total += sum;
    const digits = String(o.number).length;
    if (digits === 2) t.twoDigit += sum;
    else if (digits === 3) t.threeDigit += sum;
  }
  return t;
}

/**
 * Customer names, most recently used first (latest entry time of any of
 * their orders), for the entry sheet's quick picks.
 */
export function recentCustomers(orders: readonly Pick<Order, "name" | "tm" | "color">[]): { name: string; color: string }[] {
  const latest = new Map<string, { tm: number; color: string }>();
  for (const o of orders) {
    const name = customerName(o.name);
    const seen = latest.get(name);
    if (!seen) latest.set(name, { tm: o.tm, color: o.color });
    else if (o.tm > seen.tm) seen.tm = o.tm;
  }
  return [...latest]
    .sort((a, b) => b[1].tm - a[1].tm)
    .map(([name, { color }]) => ({ name, color }));
}
