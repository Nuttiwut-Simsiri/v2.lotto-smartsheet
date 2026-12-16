# Data Model Map

Audit date: 2026-12-16 · Baseline commit: `b9ca85d`

## 1. Summary

There is **no relational database and no ORM**. Data lives in three places:

| Store | Technology | What it holds | Shared across devices? |
|---|---|---|---|
| `mainStore` | Zustand `persist` → browser `localStorage` | orders, entry form, staging, summary, paid status, totals, sync flags | No |
| `Reward&HPNumbers` | Zustand `persist` → browser `localStorage` | payout rates, half-pay lists, draw results, prize total | No |
| `user_orders:<email>` | Upstash Redis (one string key per signed-in user) | the `orders` array only, as JSON | Yes |

Only `orders` reaches the cloud. Paid status, rates, half-pay numbers and draw results exist **only in the browser where they were entered**.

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
`id, name, number (space-joined), top, tod, bot, sum, isPaid`, plus an untyped `color` added at runtime (`as any`).

### `Rewards` / `HPNumbersProps`
`Rewards` holds 4 rate strings. `HPNumbersProps` holds `threeDigit` and `twoDigit`, each a 3-item string tuple `[label, numbers, "/"]`, where only index 1 carries data and index 0 is used as a lookup key.

## 3. `localStorage` key `mainStore` (version 0, no migrations)

`persist` is configured with only a `name`, so **the entire store is written on every `set()`**, including transient fields:

`orders, uniqOrder, stagedOrders, newOrders, filterKeyword, previewOrder, previewOrderForUser, summaryOrders, total, currentAmount, isloaded, isSyncing, lastSynced`.

Consequences:
* Each keystroke in an entry field rewrites the whole order list to `localStorage`.
* `isSyncing: true` can be persisted if the tab closes mid-sync.
* Any future change to the shape of this state needs a `version` + `migrate` function, otherwise existing browsers load the old shape.

## 4. `localStorage` key `Reward&HPNumbers` (version 0, no migrations)

`rewards, HPNumbers, topTwoDigit, botTwoDigit, topThreeDigit, botThreeDigit1, botThreeDigit2, allWinOrders`.

`rewards` is still persisted but **no longer read** since the payout rates became fixed (2026-12-16). It is left in place so existing browsers load without a migration; remove it together with a `persist` version bump.

`setHPN` mutates the stored object in place before calling `set` (works today, but fragile).

## 5. Cloud store (Upstash Redis)

Server actions in [src/actions/kvActions.ts](../../src/actions/kvActions.ts):

| Action | Behavior | Used? |
|---|---|---|
| `saveOrdersToCloud(orders)` | `SET user_orders:<session email> = JSON.stringify(orders)` | Yes |
| `fetchOrdersFromCloud()` | `GET`, parse if string | Yes |
| `deleteOrdersFromCloud()` | `DEL` | **No** (dead code) |

* The key comes from the server-side session, so one user cannot read or write another user's key.
* No server-side validation of the payload: any JSON the client sends is stored.
* No TTL, no versioning, no history, no backup. Each save overwrites the whole value.

## 6. Sync lifecycle

```
Home page mounts ──► CloudHydration ──► hydrateCloud()
                                           │ cloud has ≥1 order → replace local orders, re-summarize
                                           │ cloud empty / error → keep local orders
                                           ▼
Any order change ──► syncToCloud() ──► debounce 2 s ──► saveOrdersToCloud(all orders)
Tab close        ──► forceSyncToCloud() (async in beforeunload; may not complete)
"ลบทั้งหมด"      ──► orders = [] ──► sync ──► cloud value becomes "[]"
```

Data-integrity risks (current behavior, not yet changed):

| # | Risk | Scenario |
|---|---|---|
| D1 | **Last write wins across devices** | Phone and iPad both open; each saves its full list; the later save silently erases the other's new orders |
| D2 | **Hydration replaces local data** | Orders entered offline (or before a save completed) are overwritten by the cloud copy on the next home-page load |
| D3 | **Failed hydration then save** | Network error on load keeps the stale local list; the next edit uploads it over newer cloud data |
| D4 | **Lost final edits** | Changes in the last 2 s before closing the tab may never reach the cloud (they remain in `localStorage` on that device) |
| D5 | **Delete-all is unrecoverable** | One confirmation, then the cloud copy is overwritten with `[]`; no backup exists |
| D6 | **Device-only settings** | Paid marks, rates, half-pay lists and results are not in the cloud |
| D7 | Hydration runs only on `/` | Opening `/summary` or `/payment` directly shows this device's local data only |

## 7. Data that does not exist

The master prompt assumes several things this app does not store. Listing them so nobody builds against data that isn't there:

* No customer table: customers are derived from orders (name + colour).
* No draw rounds (งวด) and no historical records: one flat list per user, cleared manually.
* No dates on orders except the entry timestamp `tm` (not shown in the UI).
* No payout ledger: prizes are computed on the fly and never stored per order.
* No audit trail of edits or deletions.

## 8. Rules for any future schema change

1. Add `version` and `migrate` to both `persist` configs **before** changing their shape.
2. Keep reading the existing Redis value format (`Order[]` as JSON). Any new cloud format must read the old one.
3. Before a cloud format change: export every user's key (there are two whitelisted users) to a dated JSON backup and verify it parses.
4. Never call `deleteOrdersFromCloud` or overwrite a key as part of a migration without a verified backup.
