# Data Model Map

Audit date: 2026-12-16 · Baseline commit: `b9ca85d` · **Updated for Milestone 2 (rounds and the new cloud format).** Where this page describes the baseline, it says so.

## 1. Summary

There is **no relational database and no ORM**. Data lives in these places:

| Store | Technology | What it holds | Shared across devices? |
|---|---|---|---|
| `mainStore` (v1) | Zustand `persist` → browser `localStorage` | current round's orders, paid marks (`paidCustomers`), entry form, staging, summary, totals | Through the cloud workspace |
| `Reward&HPNumbers` (v1) | Zustand `persist` → browser `localStorage` | current round's draw results and half-pay lists | Through the cloud workspace |
| `rounds` (v1) | Zustand `persist` → browser `localStorage` | current round id and start time, closed rounds (history), last synced copy + revision | Through the cloud workspace |
| `lotto:workspace:<email>` | Upstash Redis | the **workspace**: current round + up to 4 closed rounds | Yes |
| `lotto:workspace-rev:<email>` | Upstash Redis | revision number of the workspace | Yes |
| `user_orders:<email>` | Upstash Redis | the baseline format (bare `Order[]`). Read when no workspace exists; still written with the current round's orders on every save so the previous app version works after a rollback | Yes |
| `user_orders_backup_v1:<email>` | Upstash Redis | copy of `user_orders` taken before the first workspace save; written once, never changed | Yes |

## 2. Domain types ([src/types/order.ts](../../src/types/order.ts), [src/types/rewards.ts](../../src/types/rewards.ts))

### `Order` (the stored record)

| Field | Type | Meaning | Notes |
|---|---|---|---|
| `id` | string | `nanoid()` | Kept from the first entry when duplicates merge |
| `tm` | number | entry timestamp (ms) | Used for sort order |
| `name` | string | customer name | May be empty (see BUSINESS_LOGIC_MAP B4) |
| `number` | string | 2- or 3-digit number | String, so leading zeros survive; not validated |
| `top` | number | amount on บน | |
| `tod` | number | amount on โต๊ด | |
| `bot` | number | amount on ล่าง | |
| `sum` | number | **derived**: customer subtotal on that customer's last row, else 0 | Recomputed by `summarize()`; stored anyway |
| `color` | string | HSL colour; together with `name` it identifies the customer | |

### `NewOrder` (entry form state)
`id, tm, name, number, price, setType, color`. Initial values include a placeholder `name: "Luffy"`, `number: "123"`, `price: 10`; they are overwritten as soon as a modal opens.

### `SummaryOrder` (per customer)
`id, name, number (space-joined), top, tod, bot, sum, isPaid, color?`. Since Milestone 2 one row per customer **name**.

### `Rewards` / `HPNumbersProps`
`Rewards` holds 4 rate strings. `HPNumbersProps` holds `threeDigit` and `twoDigit`, each a 3-item string tuple `[label, numbers, "/"]`, where only index 1 carries data and index 0 is used as a lookup key.

## 3. `localStorage` key `mainStore`

**Since Milestone 2: version 1.** `migrateMainStore` (v0 → v1) merges same-name customers, names empty ones "ไม่ระบุชื่อ", turns `NaN` amounts into 0 and moves paid marks from summary rows to `paidCustomers` (a merged customer is paid only if every part was). `isSyncing` and `isloaded` are no longer stored. Since Milestone 7 the sync status (saving / failed) is not a field of any persisted store: it lives in `useSyncStatus` (page session only), because each change of a persisted store rewrites it in full in `localStorage`. What is stored did not change. The rest of this section describes the baseline (version 0).

`persist` is configured with only a `name`, so **the entire store is written on every `set()`**, including transient fields:

`orders, uniqOrder, stagedOrders, newOrders, filterKeyword, previewOrder, previewOrderForUser, summaryOrders, total, currentAmount, isloaded, isSyncing, lastSynced`.

Consequences:
* Each keystroke in an entry field rewrites the whole order list to `localStorage`.
* `isSyncing: true` can be persisted if the tab closes mid-sync.
* Any future change to the shape of this state needs a `version` + `migrate` function, otherwise existing browsers load the old shape.

## 4. `localStorage` key `Reward&HPNumbers`

**Since Milestone 2: version 1**, which drops `rewards` and `allWinOrders`, and `setHPN` no longer mutates the stored object. The rest of this section describes the baseline (version 0).

`rewards, HPNumbers, topTwoDigit, botTwoDigit, topThreeDigit, botThreeDigit1, botThreeDigit2, allWinOrders`.

`rewards` is still persisted but **no longer read** since the payout rates became fixed (2026-12-16). It is left in place so existing browsers load without a migration; remove it together with a `persist` version bump.

`setHPN` mutates the stored object in place before calling `set` (works today, but fragile).

## 5. Cloud store (Upstash Redis), since Milestone 2

Server actions in [src/actions/cloudActions.ts](../../src/actions/cloudActions.ts). The key always comes from the server-side session.

| Action | Behavior |
|---|---|
| `loadWorkspace()` | Reads the workspace and its revision. No workspace yet → builds one from `user_orders` (revision 0). A stored workspace that fails the shape check is reported as an error and **never replaced**. |
| `saveWorkspace(ws, expectedRev)` | Checks the shape and size (≤ 900 KB), then runs one Redis script: if the stored revision ≠ `expectedRev`, nothing is written (`conflict`). Otherwise: on the first save copies `user_orders` to `user_orders_backup_v1` (only if that key does not exist), writes the workspace, writes the current orders to `user_orders`, and increments the revision. |

The workspace ([src/domain/workspace.ts](../../src/domain/workspace.ts)): `{ schema: 2, current: Round, history: Round[] }`, where `Round = { id, startedAt, closedAt?, orders, paidCustomers, results, halfPay }`. History is newest first, at most 4.

`results` = `{ firstPrize?, top2digit, bot2digit, top3digit, bot3digit1, bot3digit2 }`, all strings of digits. `firstPrize` (รางวัลที่ 1, 6 digits) was added in Milestone 6 with the owner's approval (2026-12-17). It is optional: rounds saved before have none. `top3digit` and `top2digit` are its last 3 and 2 digits, still stored because the prize rules read them. When merging, a field missing on one side counts as empty, so an older round never erases a `firstPrize` entered on another device. The browser store `Reward&HPNumbers` holds it as `firstPrize` (no version change: a missing field starts empty). Milestone 7 checked a save and a load of `firstPrize` against the live database.

The baseline actions `saveOrdersToCloud`, `fetchOrdersFromCloud` and the unused `deleteOrdersFromCloud` were removed with `kvActions.ts`.

## 6. Sync lifecycle, since Milestone 2

[src/sync/cloudSync.ts](../../src/sync/cloudSync.ts), started by `<CloudSync />` in the root layout on every page except sign-in.

```
App opens / returns to foreground ──► load: fetch workspace
      unsaved local changes? ── no ──► take the cloud copy
                              └─ yes ─► three-way merge (last synced copy, this device, cloud) ──► save
Any change (orders, paid marks, results, half-pay, round) ──► wait 2 s ──► save(revision)
      revision still current ──► stored, revision + 1
      another device saved    ──► load + merge ──► save again (up to 3 times)
Tab hidden / closed ──► save now (best effort; anything unsent stays in this browser and is merged next time)
"เริ่มงวดใหม่" ──► current round moves to history, empty round starts ──► save now
```

Merge rules (details in `mergeWorkspace`): orders are matched by id; additions on both sides are kept; a deletion on one side wins over an untouched order; amounts topped up on both sides are added together; paid marks, results and half-pay change field by field; changes made to a round another device closed go into that round in history. On the very first sync of a device the cloud's orders win if it has any, and this device's paid marks, results and half-pay fill what the cloud lacks.

Status of the baseline risks:

| # | Risk (baseline) | Status |
|---|---|---|
| D1 | Last write wins across devices | **Fixed**: revision check + merge |
| D2 | Hydration replaced unsynced local orders | **Fixed**: unsaved changes are merged |
| D3 | A failed load followed by a save overwrote newer cloud data | **Fixed**: nothing is saved until a load succeeds in the session |
| D4 | Last edits before closing the tab could be lost | **Mitigated**: kept in the browser and merged on the next load |
| D5 | Delete-all was unrecoverable | **Fixed**: closing a round keeps it in history (4 rounds) and it can be reopened; the baseline list is backed up once |
| D6 | Paid marks, results and half-pay were device-only | **Fixed**: part of the round. (Payout rates are constants.) |
| D7 | Hydration ran only on `/` | **Fixed**: sync runs on every page |

Verified against Upstash on 2026-12-17 with `npm run test:upstash` (test keys only, deleted afterwards): legacy read, one-time backup, compare-and-set, revision count, rollback copy. 6/6 passed.

## 7. Data that does not exist

The master prompt assumes several things this app does not store. Listing them so nobody builds against data that isn't there:

* No customer table: customers are derived from orders (name + colour).
* Draw rounds exist since Milestone 2, but only the newest 4 closed rounds are kept.
* No dates on orders except the entry timestamp `tm` (not shown in the UI).
* No payout ledger: prizes are computed on the fly and never stored per order.
* No audit trail of edits or deletions.

## 8. Rules for any future schema change

1. Add `version` and `migrate` to both `persist` configs **before** changing their shape.
2. Keep reading the existing Redis value format (`Order[]` as JSON). Any new cloud format must read the old one.
3. Before a cloud format change: export every user's key (there are two whitelisted users) to a dated JSON backup and verify it parses.
4. Never call `deleteOrdersFromCloud` or overwrite a key as part of a migration without a verified backup.
