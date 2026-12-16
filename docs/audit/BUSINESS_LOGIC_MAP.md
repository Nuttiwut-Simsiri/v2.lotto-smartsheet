# Business Logic Map

Audit date: 2026-12-16 · Baseline commit: `b9ca85d`

This document records how the app calculated at the baseline commit. Sections 1–7 describe that baseline; **the changes approved since then are listed in section 0 and override it.** Changes need explicit approval.

Every rule is pinned by automated tests (`npm test`): [lotteryUtils.test.ts](../../src/utils/lotteryUtils.test.ts), [useMainStore.test.ts](../../src/hooks/useMainStore.test.ts), [prize.test.ts](../../src/domain/prize.test.ts), [settlement.test.ts](../../src/domain/settlement.test.ts), [orders.test.ts](../../src/domain/orders.test.ts), [entry.test.ts](../../src/domain/entry.test.ts), [workspace.test.ts](../../src/domain/workspace.test.ts), [cloudSync.test.ts](../../src/sync/cloudSync.test.ts).

---

## 0. Approved changes since the baseline

| Date | Change | Code |
|---|---|---|
| 2026-12-16 | Payout rates are fixed: 3 บน 550, 3 โต๊ด 100, 3 ล่าง 120, 2 บน/ล่าง 70 (the prize formula is unchanged) | [rates.ts](../../src/domain/rates.ts) |
| 2026-12-16 | Commission stays fixed at 20 % (owner confirmed; no setting) | [settlement.ts](../../src/domain/settlement.ts) |
| 2026-12-16 | **A customer is identified by name only** (trimmed). The same name entered from any screen is the same customer: one colour (that of the first order), one total, one bill, one paid mark. Renaming onto an existing name merges the two; the result is paid only if both were. Replaces section 3 | [orders.ts](../../src/domain/orders.ts) |
| 2026-12-16 | Paid marks are kept per customer name (`paidCustomers`) and synced to the cloud. Replaces the paid part of section 4 | [orders.ts](../../src/domain/orders.ts) |
| 2026-12-16 | Entry checks in both modals: a name is required, the number must be 2 or 3 digits, the price must be more than 0, and a type with โต๊ด is refused for 2-digit numbers (2 ตัวมีแค่บนและล่าง). The add button is disabled and the reason is shown | [entry.ts](../../src/domain/entry.ts) |
| 2026-12-16 | Orders already stored without a name are counted under the customer "ไม่ระบุชื่อ"; stored `NaN` amounts become 0 (they already counted as 0) | [orders.ts](../../src/domain/orders.ts) |
| 2026-12-16 | A draw result that has not been entered never matches (so an empty-number order can no longer win) | [prize.ts](../../src/domain/prize.ts) |
| 2026-12-16 | The prize total on `/summary` is computed from the current orders and results, no longer a value stored while `/payment` was open | [usePrizeTotal.ts](../../src/hooks/usePrizeTotal.ts) |
| 2026-12-16 | Rounds (งวด): "ลบทั้งหมด" became "เริ่มงวดใหม่". The current round (orders, paid marks, results, half-pay lists) moves to history; the new round starts with no orders, no paid marks and no results, and keeps the half-pay lists. History keeps the newest 4 rounds; a closed round can be reopened while the current round has no orders | [workspace.ts](../../src/domain/workspace.ts) |

---

## 1. Where the calculations live

| Calculation | Source of truth | Runs where |
|---|---|---|
| Expanding an entry into orders (types, ชุด permutations) | `calculatePreviewOrders()` in [src/utils/lotteryUtils.ts](../../src/utils/lotteryUtils.ts#L52-L110) | Client, Zustand store |
| Digit permutations | `nPermute()` in [src/utils/lotteryUtils.ts](../../src/utils/lotteryUtils.ts#L22-L47) (the second copy in the payment page was removed in Milestone 1) | Client |
| Merging duplicate numbers | `consolidateOrders()` in [src/utils/lotteryUtils.ts](../../src/utils/lotteryUtils.ts#L115-L136) | Client |
| Order sort order | Inlined 4 times in [src/hooks/useMainStore.tsx](../../src/hooks/useMainStore.tsx) (`addOrder`, `addOrderForUser`, `commitStagedOrders`, `hydrateCloud`) | Client |
| Per-customer totals, grand total, amount received | `summarize()` and `onPaidOrder()` in [src/hooks/useMainStore.tsx](../../src/hooks/useMainStore.tsx#L231-L320) | Client |
| Prize (winning) calculation | [src/domain/prize.ts](../../src/domain/prize.ts), called by `/payment` (moved out of the page in Milestone 1, unchanged) | Client, on every render |
| Settlement (20 % commission, transfer to/from dealer) | [src/domain/settlement.ts](../../src/domain/settlement.ts), called by `AdminSummaryTable` (moved in Milestone 1, unchanged) | Client, on every render |
| Bill breakdown (บน / โต๊ด / ล่าง per customer) | Inline in [src/components/summary/SummaryTable.tsx](../../src/components/summary/SummaryTable.tsx#L20-L27) | Client |
| PromptPay QR payload | `generate.anyId()` (promptparse) in [src/components/payment/BillSlip.tsx](../../src/components/payment/BillSlip.tsx#L27-L34) | Client |

There is **no server-side calculation**. The server only stores and returns the `orders` array (see [DATA_MODEL_MAP.md](DATA_MODEL_MAP.md)).

---

## 2. Order entry

### 2.1 Input fields

| Field | Control | Normalization today |
|---|---|---|
| Customer name (`name`) | free text | none (not trimmed; may be empty) |
| Number (`number`) | `type="text" inputMode="numeric" maxLength=3` | **none**: kept as a string, so leading zeros are preserved, but 1-digit values, letters and spaces are not rejected |
| Price (`price`) | `type="number" step=5 min=0` | `parseInt(value) \|\| 0` in the main entry modal; **`parseInt(value)` with no fallback** in the per-customer modal, so a cleared field gives `NaN` |
| Type (`setType`) | 12 buttons | string, see 2.2 |

### 2.2 Type → order expansion (`calculatePreviewOrders`)

`price` is applied **in full** to each column and to each permutation. It is never divided.

| `setType` | Orders produced | `top` | `tod` | `bot` |
|---|---|---|---|---|
| `บน` | 1 (the number) | price | 0 | 0 |
| `โต๊ด` | 1 | 0 | price | 0 |
| `ล่าง` | 1 | 0 | 0 | price |
| `บน+ล่าง` | 1 | price | 0 | price |
| `บน+โต๊ด` | 1 | price | price | 0 |
| `บน+ล่าง+โต๊ด` | 1 | price | price | price |
| `ชุด (…)` (any type starting with `ชุด`) | one per **unique** digit permutation | price if label contains `บน` | price if label contains `โต๊ด` | price if label contains `ล่าง` |
| anything else, including the initial empty `""` | 1 | price | 0 | 0 |

Permutation counts (from `nPermute`, Heap's algorithm, then de-duplicated):

| Input | Permutations | Example |
|---|---|---|
| 3 distinct digits | 6 | `123` → 123, 213, 312, 132, 231, 321 |
| 3 digits, one repeated | 3 | `112` → 112, 211, 121 |
| 3 identical digits | 1 | `111` |
| 2 distinct digits | 2 | `12` → 12, 21 |
| 2 identical digits | 1 | `11` |

Example: `ชุด (บน+โต๊ด)` on `123` at 10 baht → 6 orders, each `top=10, tod=10, bot=0` → 120 baht in total.

### 2.3 Staging (main "เพิ่ม" modal)

1. Opening the modal sets `name=""`, `number=""`, and a **new colour** `stringToColor("Guest", now)`.
2. Typing updates `previewOrder` on every keystroke.
3. "เพิ่มลงรายการชุดนี้" / Enter moves `previewOrder` into `stagedOrders` and clears `number` (name, price, type, colour are kept for rapid entry).
4. "ยืนยันและบันทึกข้อมูลทั้งหมด" merges `stagedOrders` into `orders` (see 2.5) and triggers a cloud sync.
5. Closing without confirming keeps `stagedOrders` in localStorage; they reappear next time the modal opens.

### 2.4 Per-customer modal ("แก้ไข" on a customer card)

* Adds directly to `orders` with `addOrderForUser()` (no staging step), using that customer's name **and colour**.
* Deletes a single order with `removeOrder(id)`, **with no confirmation**.
* There is no way to change the amounts of an existing order; the only path is delete and re-add.

### 2.5 Merging duplicates (`consolidateOrders`)

* Key: `` `${name || 'Unknown'}-${number}-${color || 'default'}` ``.
* Orders with the same key are merged by **adding** `top`, `tod` and `bot`. The first order's `id` and `tm` are kept.
* It runs over the whole list on every add, so the stored list never holds two rows with the same customer + number.

### 2.6 Sort order

After every add or hydrate, orders are sorted by `tm` ascending, then (stable sort) by the position of the customer's first appearance in the merged list. Result: customers appear in the order of their first row **in the stored list**; within a customer, rows are in entry order. For entries made in the app this is the order customers were first entered. After loading from the cloud it follows the order of the cloud list, not the earliest timestamp.

---

## 3. Customer identity

A "customer" is the pair **(`name`, `color`)**, not the name alone.

* The main entry modal assigns a **new colour every time it is opened**. Entering an existing customer's name there therefore creates a **second, separate customer** with the same name and a different colour. Their rows are not merged, they get separate totals, and separate bills.
* "สลับสี" (`refreshColor`) also creates a new identity for subsequent entries.
* Places that use name + colour: `consolidateOrders`, `summarize`, `uniqOrder`, the per-customer modal history, `updateCustomerName` (rename).
* Places that use **name only**: the filter dropdown and table filter (`filterKeyword`), bill details (`openDetails` in `SummaryTable`), grouping on the prize page (`groupedWinners`), React `key` in the filter `<option>` list.

This mix is the source of several suspected bugs listed in section 8.

---

## 4. Totals and payment status (`summarize`, `onPaidOrder`)

For each customer group (name + colour) **with a non-empty name**:

```
top  = Σ order.top
tod  = Σ order.tod
bot  = Σ order.bot
sum  = top + tod + bot
```

* `total` = Σ `sum` over all customers.
* `currentAmount` (ยอดรับปัจจุบัน) = Σ `sum` over customers marked paid.
* `isPaid` is carried over from the previous summary by matching name + colour.
* The customer's `sum` is written onto the **last** order row of that customer; all other rows get `sum = 0`. That is why the "รวม" column on the home table shows a value only on each customer's last row.
* Orders whose `name` is empty are kept in `orders` and shown in the table, but are **excluded from all totals**.
* Missing or `NaN` amounts count as 0 in all totals (`o.top || 0`), although the order row itself still holds `NaN` (see B1).
* Number arithmetic is plain JavaScript numbers. No rounding is applied anywhere; amounts are integers in practice because inputs go through `parseInt`.

---

## 5. Prize calculation (`/payment` page)

Inputs (stored in localStorage only):

| Result field | Key in store |
|---|---|
| 2 ตัว บน | `topTwoDigit` |
| 2 ตัว ล่าง | `botTwoDigit` |
| 3 ตัว บน | `topThreeDigit` |
| 3 ตัว ล่าง (1), (2) | `botThreeDigit1`, `botThreeDigit2` |

Payout rates are **fixed** in [src/domain/rates.ts](../../src/domain/rates.ts) (owner decision, 2026-12-16; previously editable per device with defaults 900 / 150 / 450 / 90). They are strings read with `parseInt`, as before.

| Rate | Key | Fixed value | Used for |
|---|---|---|---|
| 3 บน | `topThreeDigit` | 550 | 3-digit top |
| 3 โต๊ด | `todThreeDigit` | 100 | 3-digit tod |
| 3 ล่าง | `botThreeDigit` | 120 | 3-digit bottom |
| 2 บน,ล่าง | `top2Digit` | 70 | **both** 2-digit top **and** 2-digit bottom |

### 5.1 Half-pay (เลขอั้น / จ่ายครึ่ง) list

1. Both textareas (3-digit and 2-digit) are split on newlines, joined with spaces, then split on spaces into one list.
2. **Every entry is expanded to all its permutations.** Entering `12` makes both `12` and `21` half-pay; entering `123` makes all six permutations half-pay.
3. For top/bottom: `payRate = 0.5` if the order's number is in the expanded list, else `1`.
4. For tod: `payRateTod = 0.5` if **any** permutation of the order's number is in the list, else `1`.

### 5.2 Winning rules, evaluated per order

Each rule that matches **adds** to `rewardPrice` (an order can win on several rules):

| Rule | Condition | Prize |
|---|---|---|
| 2 บน | `top > 0` and `number == topTwoDigit` | `top × payRate × rate(top2Digit)` |
| 2 ล่าง | `bot > 0` and `number == botTwoDigit` | `bot × payRate × rate(top2Digit)` |
| 3 บน | `top > 0` and `number == topThreeDigit` | `top × payRate × rate(topThreeDigit)` |
| 3 ล่าง | `bot > 0` and `number` equals `botThreeDigit1` **or** `botThreeDigit2` | `bot × payRate × rate(botThreeDigit)` |
| 3 โต๊ด | `tod > 0` and any permutation of `number` equals `topThreeDigit` (includes the exact number) | `tod × payRateTod × rate(todThreeDigit)` |

Notes on current behavior:

* A 3-digit order with both `top` and `tod` on the exact winning number wins **both** 3 บน and 3 โต๊ด.
* A 3-digit order with `bot` that matches both ล่าง results is paid **once** (it is an OR).
* **2-digit โต๊ด is accepted at entry and counted in the purchase total, but never pays out**: a 2-digit number's permutations can never equal a 3-digit result.
* `halfPayRate` on a winning row reflects only the **last** rule that matched.
* An empty or invalid rate makes `parseInt` return `NaN`. That winning row and its customer group show `NaN`, but the prize total counts the row as 0. Decimal rates are truncated (`"90.9"` pays 90).

### 5.3 Prize totals

* `totalReward` = Σ `rewardPrice` of winning orders.
* It is written into the reward store as `allWinOrders` **only while the `/payment` page is open**. The summary page reads this stored value, so it is stale until `/payment` is visited after results or orders change.
* Winners are grouped **by name only** for display and for the congratulation slip.

---

## 6. Settlement (`/summary` → สรุปการเงิน)

Hard-coded constants in [AdminSummaryTable.tsx](../../src/components/admin/AdminSummaryTable.tsx#L11-L15):

```
commission  (รายได้ 20%)          = total × 0.20
dealerDiff                       = allWinOrders − total × 0.80
  dealerDiff < 0 → label "จ่ายให้เจ้าเพิ่ม", shows |dealerDiff|
  dealerDiff ≥ 0 → label "เจ้าโอนให้เพิ่ม",  shows |dealerDiff|
outstanding (ค้างชำระ)            = total − currentAmount
received    (ยอดรับปัจจุบัน)       = currentAmount
prizes      (ยอดถูกหวย)           = allWinOrders
```

Worked example: total 1,000, prizes 300 → commission 200; dealerDiff = 300 − 800 = −500 → "จ่ายให้เจ้าเพิ่ม 500".

---

## 7. Bills and slips

* **Bill slip** (`BillSlip`): rows are the customer's orders (filtered by **name only**), each row total is `top + tod + bot`; the breakdown boxes sum `top`, `tod`, `bot` over those rows; the grand total shown is the summary `sum` (filtered by name **and** colour). If two customers share a name, the rows and the grand total can disagree.
* **PromptPay QR**: `generate.anyId({ type: 'MSISDN', target: NEXT_PUBLIC_PROMPTPAY_ID, amount: sum })`; hidden when `sum` is 0 or the toggle is off.
* **Congratulation slip**: lists each winning order's number, the label (e.g. `(บน) 10 (โต๊ด) 10`) and `rewardPrice`; total = grouped `rewardPrice`.
* Both are rendered to JPEG with `html-to-image` and shared via the Web Share API, or downloaded when sharing files is unsupported.

---

## 8. Bugs found in the audit: all fixed in Milestone 2 (approved 2026-12-16)

| # | Baseline behavior | Fix |
|---|---|---|
| B1 | Clearing the price in the per-customer modal stored `NaN` (counted as 0) | Price falls back to 0 and an order with price 0 is refused; stored `NaN` becomes 0 |
| B2 | The per-customer modal could add an order with an empty number, which "won" 2 ตัวบน while that result was empty | Empty numbers are refused; an empty result never matches |
| B3 | Numbers were not validated | 2 or 3 digits only, in both modals |
| B4 | Orders with an empty name were shown but left out of every total | A name is required at entry; stored ones count under "ไม่ระบุชื่อ" |
| B5 | Some screens identified customers by name + colour, others by name only | Name only, everywhere |
| B6 | The prize total on `/summary` updated only while `/payment` was open | Computed where it is shown |
| B7 | 2-digit โต๊ด was sold but could never pay out | 2-digit numbers cannot be bought as โต๊ด (owner: not offered). Orders stored before the fix are unchanged |
| B8 | Paid marks were not synced | Synced with the round |
| B9 | Per-customer modal orders could take another customer's colour and split the customer | The modal sets the customer's colour; name-only identity makes a split impossible |

---

## 9. Decisions (2026-12-16)

1. **Customer identity:** the same name is the same customer.
2. **2-digit โต๊ด:** does not exist; only 2 บน and 2 ล่าง are sold.
3. **Bugs B1–B9:** fix all, as long as the results are correct.
4. **Commission:** fixed at 20 %.
5. **Rounds:** wanted, with a short history (3–4 rounds); 4 are kept.
