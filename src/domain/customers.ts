// Customers of the current round and their past rounds (Milestone 5).
// A customer is identified by name (owner's decision, 2026-12-16). No new
// money maths here: totals are plain sums of the order amounts, prizes come
// from prize.ts through roundReport().
import type { Order } from "@/types/order";
import { normalizeOrders } from "./orders";
import { roundReport, type CustomerLine } from "./roundReport";
import type { Round } from "./workspace";

export interface Customer {
  name: string;
  color: string;
  /** This customer's orders, in list order. */
  orders: Order[];
  total: number;
  isPaid: boolean;
  /** Prize won in this round with the results entered so far (0 if none). */
  prize: number;
}

/** One entry per customer, in the order the list shows them (first order first). */
export function customersWithTotals(
  orders: readonly Order[],
  paidCustomers: readonly string[],
  prizeByName: ReadonlyMap<string, number> = new Map(),
): Customer[] {
  const paid = new Set(paidCustomers);
  const byName = new Map<string, Customer>();
  for (const o of orders) {
    if (!o.name) continue;
    let c = byName.get(o.name);
    if (!c) {
      c = { name: o.name, color: o.color, orders: [], total: 0, isPaid: paid.has(o.name), prize: prizeByName.get(o.name) ?? 0 };
      byName.set(o.name, c);
    }
    c.orders.push(o);
    c.total += o.top + o.tod + o.bot;
  }
  return [...byName.values()];
}

/** Text as compared by the search: no surrounding or repeated spaces, lower case. */
function searchable(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLocaleLowerCase("th");
}

/** True when `name` contains `query` (case and extra spaces ignored); an empty query matches all. */
export function matchesCustomer(name: string, query: string): boolean {
  const q = searchable(query);
  return q === "" || searchable(name).includes(q);
}

export interface CustomerRound {
  roundId: string;
  startedAt: number;
  closedAt?: number;
  entries: number;
  sum: number;
  prize: number;
  isPaid: boolean;
}

interface RoundCustomers {
  lines: Map<string, CustomerLine>;
  /** Number of entries (normalized orders) per customer name. */
  entries: Map<string, number>;
}

/**
 * A closed round's report, worked out once per round (Milestone 7): opening a
 * customer page computed every past round again. Rounds in the stores are
 * replaced, never changed in place, so the round object is a safe key.
 */
const roundCustomers = new WeakMap<Round, RoundCustomers>();
function customersOfRound(round: Round): RoundCustomers {
  let found = roundCustomers.get(round);
  if (!found) {
    const entries = new Map<string, number>();
    for (const o of normalizeOrders(round.orders)) entries.set(o.name, (entries.get(o.name) ?? 0) + 1);
    const lines = new Map<string, CustomerLine>();
    for (const c of roundReport(round).customers) if (!lines.has(c.name)) lines.set(c.name, c);
    found = { lines, entries };
    roundCustomers.set(round, found);
  }
  return found;
}

/** The customer's line in each closed round they bought in, newest first (as stored). */
export function customerHistory(history: readonly Round[], name: string): CustomerRound[] {
  const lines: CustomerRound[] = [];
  for (const round of history) {
    const { lines: byName, entries } = customersOfRound(round);
    const line = byName.get(name);
    if (!line) continue;
    lines.push({
      roundId: round.id,
      startedAt: round.startedAt,
      closedAt: round.closedAt,
      entries: entries.get(name) ?? 0,
      sum: line.sum,
      prize: line.prize,
      isPaid: line.isPaid,
    });
  }
  return lines;
}
