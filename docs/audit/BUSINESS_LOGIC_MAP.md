# Business Logic Map

Audit date: 2026-12-16 · Baseline commit: `b9ca85d`

This document records how the app calculates today. It is the reference for regression tests. **Every rule here is the current behavior, including the ones marked as suspected bugs.** Nothing in this document is a proposal to change a rule; changes need explicit approval (see "Open questions" at the end).

Since Milestone 1 every rule below is pinned by automated tests: [lotteryUtils.test.ts](../../src/utils/lotteryUtils.test.ts), [useMainStore.test.ts](../../src/hooks/useMainStore.test.ts), [prize.test.ts](../../src/domain/prize.test.ts), [settlement.test.ts](../../src/domain/settlement.test.ts). Run `npm test`.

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

## 8. Suspected bugs in current behavior (not fixed; need a decision)

| # | Behavior | Where | Impact |
|---|---|---|---|
| B1 | Clearing the price in the per-customer modal stores `NaN` in the order | [UserOrdersConfig.tsx:125](../../src/components/payment/UserOrdersConfig.tsx#L125) | The row shows `NaN`; totals count it as 0, so the bet is silently not charged |
| B2 | The per-customer modal can add an order with an **empty number** (type a number, delete it, press add) | `addOrderForUser` has no guard | Empty row; with `top > 0` it also "wins" 2 ตัว บน whenever that result field is empty |
| B3 | Numbers are not validated (1 digit, letters, spaces accepted) | both entry modals | Invalid rows that can never win but are charged |
| B4 | Orders with an empty customer name are shown but excluded from every total | `summarize` | The table and the totals disagree; money can go uncounted |
| B5 | Same name + different colour are separate customers, but filter, bill details and winner grouping use name only | section 3 | A bill can list another customer's rows; winners with the same name merge |
| B6 | `allWinOrders` updates only while `/payment` is open | [payment/page.tsx:134-136](../../src/app/payment/page.tsx#L134-L136) | Settlement figures on `/summary` can be stale |
| B7 | 2-digit โต๊ด is sold but can never pay out | section 5.2 | Either intended (not offered by the dealer) or a missing rule |
| B8 | Paid status (`isPaid`) is not synced to the cloud | `onPaidOrder` | Paid marks are lost on another device or after clearing the browser |
| B9 | In the per-customer modal, new orders take the customer colour only after a type button is tapped; otherwise they get the form's last colour | `UserOrdersConfig` `onOpenModal` | Orders silently split off into a second customer with the same name (separate total and bill) |

---

## 9. Open questions for the owner

1. **Customer identity.** Should the same name entered later through the main "เพิ่ม" button join the existing customer, or is a separate customer (new colour) intended, e.g. one per bill?
2. **2-digit โต๊ด.** Should 2-digit โต๊ด pay out (and at what rate), or should the option be blocked for 2-digit numbers? Or leave as is?
3. **Bugs B1–B6, B8, B9.** May these be fixed? Each fix changes visible numbers in edge cases, so each needs approval.
4. **Commission.** Is the 20 % fixed, or should it become a setting? (No change will be made without approval.)
5. **Rounds (งวด).** The app has no concept of a draw round or history: "ลบทั้งหมด" is how a new round starts. Is round history wanted, or out of scope?
