// Draw rounds (งวด) and the cloud document that holds them.
//
// Owner's decision (2026-12-16): keep a history of the last few rounds (3-4).
// The cloud document holds the current round and up to MAX_HISTORY closed
// rounds. Each round carries everything needed to recompute it later: orders,
// paid marks, draw results and half-pay lists (payout rates and commission are
// fixed constants, see rates.ts and settlement.ts).
//
// Two devices can edit the same account. Saving uses a revision number; when
// another device saved first, the three versions (the last synced copy =
// "base", this device = "local", the cloud = "remote") are merged with
// mergeWorkspace(), so neither device's changes are silently lost.
import type { Order } from "@/types/order";
import { normalizeOrders } from "./orders";

export const MAX_HISTORY = 4;
export const WORKSPACE_SCHEMA = 2;

export interface RoundResults {
  /**
   * รางวัลที่ 1, 6 digits (Milestone 6). Optional: rounds saved before it have
   * none. top3digit and top2digit are its last digits and are still stored,
   * because the prize rules read them.
   */
  firstPrize?: string;
  top2digit: string;
  bot2digit: string;
  top3digit: string;
  bot3digit1: string;
  bot3digit2: string;
}

export interface HalfPayLists {
  /** Space-separated numbers, as typed in "3 บน เต็ง โต๊ด". */
  threeDigit: string;
  /** Space-separated numbers, as typed in "2 บน-ล่าง". */
  twoDigit: string;
}

export interface Round {
  id: string;
  startedAt: number;
  /** Set when the round is closed (moved to history). */
  closedAt?: number;
  orders: Order[];
  paidCustomers: string[];
  results: RoundResults;
  halfPay: HalfPayLists;
}

export interface Workspace {
  schema: typeof WORKSPACE_SCHEMA;
  current: Round;
  /** Closed rounds, newest first, at most MAX_HISTORY. */
  history: Round[];
}

export const EMPTY_RESULTS: RoundResults = Object.freeze({
  top2digit: "", bot2digit: "", top3digit: "", bot3digit1: "", bot3digit2: "",
}) as RoundResults;

export const EMPTY_HALF_PAY: HalfPayLists = Object.freeze({ threeDigit: "", twoDigit: "" }) as HalfPayLists;

export function newRound(id: string, startedAt: number, halfPay: HalfPayLists = EMPTY_HALF_PAY): Round {
  return { id, startedAt, orders: [], paidCustomers: [], results: { ...EMPTY_RESULTS }, halfPay: { ...halfPay } };
}

/** The workspace for an account that only has the old cloud format (a bare order list). */
export function workspaceFromLegacy(orders: Order[], id: string, now: number): Workspace {
  return { schema: WORKSPACE_SCHEMA, current: { ...newRound(id, now), orders: normalizeOrders(orders) }, history: [] };
}

/**
 * Closes the current round and starts an empty one. Draw results start empty;
 * the half-pay lists are carried over (they used to survive "ลบทั้งหมด" too)
 * and can be edited as before. History keeps the newest MAX_HISTORY rounds.
 */
export function startNewRound(ws: Workspace, id: string, now: number): Workspace {
  const closed: Round = { ...ws.current, closedAt: now };
  return {
    schema: WORKSPACE_SCHEMA,
    current: newRound(id, now, ws.current.halfPay),
    history: [closed, ...ws.history].slice(0, MAX_HISTORY),
  };
}

/**
 * Makes a closed round current again, for a round closed by mistake. Only
 * allowed while the current round has no orders (nothing is overwritten);
 * that empty round is discarded.
 */
export function reopenRound(ws: Workspace, id: string): Workspace | null {
  if (ws.current.orders.length > 0) return null;
  const round = ws.history.find((r) => r.id === id);
  if (!round) return null;
  const { closedAt: _closedAt, ...reopened } = round;
  return { schema: WORKSPACE_SCHEMA, current: reopened, history: ws.history.filter((r) => r.id !== id) };
}

/**
 * Marks a customer as paid (or not) in closed rounds, for a customer who pays
 * an old round later (owner's request 2026-12-17). Returns a new history;
 * changed rounds are new objects (screens cache reports by round object).
 * Rounds the customer did not buy in are left alone.
 */
export function setPaidInHistory(history: readonly Round[], roundIds: readonly string[], name: string, paid: boolean): Round[] {
  const ids = new Set(roundIds);
  return history.map((round) => {
    if (!ids.has(round.id) || !round.orders.some((o) => o.name === name)) return round;
    if (round.paidCustomers.includes(name) === paid) return round;
    const others = round.paidCustomers.filter((n) => n !== name);
    return { ...round, paidCustomers: paid ? [...others, name] : others };
  });
}

// ---------------------------------------------------------------------------
// Checking data that comes from the cloud or from a client
// ---------------------------------------------------------------------------

const isString = (v: unknown): v is string => typeof v === "string";
const isFiniteNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function isOrder(v: unknown): v is Order {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return isString(o.id) && isString(o.name) && isString(o.number) && isString(o.color) &&
    isFiniteNumber(o.tm) && ["top", "tod", "bot", "sum"].every((k) => o[k] === undefined || typeof o[k] === "number");
}

function isRound(v: unknown): v is Round {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  const results = r.results as Record<string, unknown> | undefined;
  const halfPay = r.halfPay as Record<string, unknown> | undefined;
  return isString(r.id) && isFiniteNumber(r.startedAt) &&
    (r.closedAt === undefined || isFiniteNumber(r.closedAt)) &&
    Array.isArray(r.orders) && r.orders.every(isOrder) &&
    Array.isArray(r.paidCustomers) && r.paidCustomers.every(isString) &&
    !!results && Object.keys(EMPTY_RESULTS).every((k) => isString(results[k])) &&
    (results.firstPrize === undefined || isString(results.firstPrize)) &&
    !!halfPay && isString(halfPay.threeDigit) && isString(halfPay.twoDigit);
}

/** True if `v` has the shape of a Workspace. Used on both sides of the network. */
export function isWorkspace(v: unknown): v is Workspace {
  if (!v || typeof v !== "object") return false;
  const w = v as Record<string, unknown>;
  return w.schema === WORKSPACE_SCHEMA && isRound(w.current) &&
    Array.isArray(w.history) && w.history.length <= MAX_HISTORY && w.history.every(isRound);
}

// ---------------------------------------------------------------------------
// Three-way merge
// ---------------------------------------------------------------------------

const orderKey = (o: Order) =>
  JSON.stringify([o.id, o.tm, o.name, o.number, o.top, o.tod, o.bot, o.color]);

type Amounts = Pick<Order, "top" | "tod" | "bot">;
const AMOUNT_KEYS = ["top", "tod", "bot"] as const;
const amountsOf = (o: Order): Amounts => ({ top: o.top || 0, tod: o.tod || 0, bot: o.bot || 0 });

/**
 * Amounts only change by adding (entering the same number again for the same
 * customer adds to the existing row), so changes from both sides are added up:
 * base + (local - base) + (remote - base).
 */
function combineAmounts(base: Order, local: Order, remote: Order): Amounts {
  const b = amountsOf(base), l = amountsOf(local), r = amountsOf(remote);
  const sum = (k: keyof Amounts) => Math.max(0, l[k] + r[k] - b[k]);
  return { top: sum("top"), tod: sum("tod"), bot: sum("bot") };
}

/** What one side added to a row the other side deleted (null if nothing). */
function addedSince(base: Order, changed: Order): Order | null {
  const b = amountsOf(base), c = amountsOf(changed);
  const added = { top: Math.max(0, c.top - b.top), tod: Math.max(0, c.tod - b.tod), bot: Math.max(0, c.bot - b.bot) };
  return AMOUNT_KEYS.some((k) => added[k] > 0) ? { ...changed, ...added } : null;
}

function mergeOrders(base: Order[], local: Order[], remote: Order[]): Order[] {
  const b = new Map(base.map((o) => [o.id, o]));
  const l = new Map(local.map((o) => [o.id, o]));
  const r = new Map(remote.map((o) => [o.id, o]));
  const same = (x?: Order, y?: Order) => !!x && !!y && orderKey(x) === orderKey(y);

  const merged: Order[] = [];
  for (const id of new Set([...r.keys(), ...l.keys()])) {
    const bo = b.get(id), lo = l.get(id), ro = r.get(id);
    if (lo && ro) {
      if (!bo) merged.push(lo);
      else if (same(lo, bo)) merged.push(ro);
      else if (same(ro, bo)) merged.push(lo);
      else merged.push({ ...lo, ...combineAmounts(bo, lo, ro) }); // changed on both sides
    } else if (lo || ro) {
      const kept = (lo ?? ro)!;
      if (!bo) merged.push(kept); // added on one side
      else if (!same(kept, bo)) {
        // deleted on one side, changed on the other: keep only what was added
        const added = addedSince(bo, kept);
        if (added) merged.push(added);
      }
    }
  }
  return normalizeOrders(merged);
}

function mergeSet(base: string[], local: string[], remote: string[]): string[] {
  const b = new Set(base), l = new Set(local), r = new Set(remote);
  return [...new Set([...remote, ...local])].filter((name) => {
    const inL = l.has(name), inR = r.has(name);
    if (inL === inR) return inL;
    return inL === b.has(name) ? inR : inL;
  });
}

function mergeFields<T extends object>(base: T, local: T, remote: T): T {
  const out = { ...remote };
  // A field missing on one side (e.g. firstPrize in a round saved before
  // Milestone 6) counts as empty, so it is not mistaken for a change.
  const value = (v: unknown) => v ?? "";
  for (const key of Object.keys(local) as (keyof T)[]) {
    if (value(local[key]) !== value(base[key])) out[key] = local[key];
  }
  return out;
}

function mergeRound(base: Round | undefined, local: Round | undefined, remote: Round | undefined): Round {
  const empty = newRound("", 0);
  const b = base ?? empty;
  const l = local ?? b;
  const r = remote ?? b;
  const starts = [l.startedAt, r.startedAt].filter((t) => t > 0);
  return {
    id: (remote ?? local ?? base)!.id,
    startedAt: starts.length > 0 ? Math.min(...starts) : 0,
    closedAt: l.closedAt ?? r.closedAt,
    orders: mergeOrders(b.orders, l.orders, r.orders),
    paidCustomers: mergeSet(b.paidCustomers, l.paidCustomers, r.paidCustomers),
    results: mergeFields(b.results, l.results, r.results),
    halfPay: mergeFields(b.halfPay, l.halfPay, r.halfPay),
  };
}

/**
 * First sync on a device. Orders: the cloud's current orders win when there
 * are any, otherwise this device's are kept (the rule before rounds existed).
 * Paid marks, results and half-pay lists used to be stored only on the
 * device, so this device's values fill whatever the cloud does not have yet.
 * History comes from the cloud.
 */
function firstSync(local: Workspace, remote: Workspace): Workspace {
  const r = remote.current, l = local.current;
  const fill = <T extends object>(cloud: T, device: T): T => {
    const out = { ...cloud };
    for (const key of Object.keys(device) as (keyof T)[]) if (!out[key]) out[key] = device[key];
    return out;
  };
  return {
    schema: WORKSPACE_SCHEMA,
    current: {
      id: r.id,
      startedAt: r.startedAt,
      orders: r.orders.length > 0 ? r.orders : normalizeOrders(l.orders),
      paidCustomers: r.paidCustomers.length > 0 ? r.paidCustomers : l.paidCustomers,
      results: fill(r.results, l.results),
      halfPay: fill(r.halfPay, l.halfPay),
    },
    history: remote.history,
  };
}

const roundsOf = (ws: Workspace | null) => (ws ? [ws.current, ...ws.history] : []);

/**
 * Merges this device's workspace with the cloud's, given the last copy both
 * agreed on. Rules:
 * - Rounds are matched by id and merged one by one.
 * - Orders are matched by id. Added on either side: kept. Deleted on one side
 *   and untouched on the other: removed. Deleted on one side and topped up on
 *   the other: only the top-up is kept. Changed on both sides: the amounts
 *   added on each side are added up; name and number follow this device.
 *   Afterwards the list is normalized (same customer + number merged).
 * - Paid marks, results and half-pay lists: a value changed on one side wins;
 *   changed on both, this device wins.
 * - If one side started a new round, it becomes current, and changes the other
 *   side made to the old round go into that round in history. If both sides
 *   started a new round, the two new rounds are merged into one.
 * With base = null (first sync on this device, e.g. right after the upgrade),
 * see firstSync().
 */
export function mergeWorkspace(base: Workspace | null, local: Workspace, remote: Workspace): Workspace {
  if (!base) return firstSync(local, remote);

  const baseRounds = new Map(roundsOf(base).map((r) => [r.id, r]));
  const localRounds = new Map(roundsOf(local).map((r) => [r.id, r]));
  const remoteRounds = new Map(roundsOf(remote).map((r) => [r.id, r]));

  const localMoved = local.current.id !== base.current.id;
  const remoteMoved = remote.current.id !== base.current.id;

  let current: Round;
  const skip = new Set<string>();
  if (localMoved && remoteMoved && local.current.id !== remote.current.id) {
    // Both started a new round: one new round with the cloud's id.
    current = { ...mergeRound(undefined, local.current, remote.current), id: remote.current.id };
    skip.add(local.current.id).add(remote.current.id);
  } else {
    const id = localMoved ? local.current.id : remote.current.id;
    current = mergeRound(baseRounds.get(id), localRounds.get(id), remoteRounds.get(id));
    delete current.closedAt;
    skip.add(id);
  }

  const history: Round[] = [];
  for (const id of new Set([...remoteRounds.keys(), ...localRounds.keys()])) {
    if (skip.has(id)) continue;
    const merged = mergeRound(baseRounds.get(id), localRounds.get(id), remoteRounds.get(id));
    if (merged.closedAt === undefined) {
      // The old current round, closed by the other side: close it now.
      merged.closedAt = (localMoved ? local.current.startedAt : remote.current.startedAt) || Date.now();
    }
    history.push(merged);
  }
  history.sort((a, b) => (b.closedAt ?? 0) - (a.closedAt ?? 0));

  return { schema: WORKSPACE_SCHEMA, current, history: history.slice(0, MAX_HISTORY) };
}

/** Stable text form, to tell whether two workspaces hold the same data. */
export function workspaceSignature(ws: Workspace): string {
  const round = (r: Round) => ({
    ...r,
    orders: r.orders.map((o) => orderKey(o)),
    paidCustomers: [...r.paidCustomers].sort(),
  });
  return JSON.stringify({ current: round(ws.current), history: ws.history.map(round) });
}
