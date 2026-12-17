# Feature Inventory

Audit date: 2026-12-16 · Baseline commit: `b9ca85d`

"Must stay" means the behavior must be preserved through the redesign. The look may change; the outcome may not.

## Routes

| Route | Nav label | Purpose | Rendering |
|---|---|---|---|
| `/` | หน้าแรก | Order list, customers, add/delete orders | Server page (reads session) + client components |
| `/summary` | สรุปยอด | Per-customer totals, paid status, bills, settlement | Client page |
| `/rewards` | รางวัล | Payout rates and half-pay (เลขอั้น) lists | Server page + client components |
| `/payment` | จ่ายเงิน | Enter draw results, compute winners and prizes, congratulation slips | Client page |
| `/history` | ประวัติ | The newest 4 closed rounds (since Milestone 2) | Client page |
| `/auth/signin` | (none) | Google sign-in | Client page |
| `/auth/error` | (none) | Sign-in error, e.g. account not on the whitelist (since Milestone 3) | Server page |
| `/api/auth/[...nextauth]` | (none) | NextAuth handlers | Route handler |

---

## F1. Authentication and access control
* **Behavior:** Google OAuth via NextAuth v5 beta. Only e-mails in a hard-coded whitelist in [src/auth.ts](../../src/auth.ts) may sign in. [src/proxy.ts](../../src/proxy.ts) redirects signed-out users to `/auth/signin` and signed-in users away from `/auth/*`. Sign-out button in the profile chip.
* **Dependencies:** `next-auth`, env `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_SECRET`.
* **Fixed in Milestone 2:** the proxy treated an Auth.js configuration error as signed in (`!!req.auth` is true for the error object), so pages opened without a session; it now requires `req.auth.user`.
* **Fixed in Milestone 3:** `/auth/error` exists (a denied account sees "บัญชีนี้ไม่ได้รับอนุญาต" instead of a 404); the sign-in page no longer shows security claims that did not describe the app ("AES-256-GCM", "Encrypted Node").
* **Known problems:** whitelist changes need a code deploy.
* **Risk:** Medium (lock-out if broken). **Must stay:** yes.

## F2. Cloud sync (multi-device)
* **Behavior (since Milestone 2):** the current round (orders, paid marks, results, half-pay lists) and round history sync on every page; changes save 2 s after the last edit; a save made on another device in between is merged, not overwritten. Sync icon in the profile chip (spinning / cloud / cloud-off, and "ซิงก์ไม่สำเร็จ" on failure). Since Milestone 7 the status is kept only for the page session (`useSyncStatus`), so it no longer rewrites the stored order list and history; behavior is the same.
* **Dependencies:** `@upstash/redis`, env `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`; server actions in `cloudActions.ts`; client in `src/sync/cloudSync.ts`.
* **Known problems:** baseline risks D1–D7 are fixed or mitigated, see [DATA_MODEL_MAP.md](DATA_MODEL_MAP.md) §6. The Redis save script was verified against Upstash on 2026-12-17 (`npm run test:upstash`).
* **Risk:** **High**: this is where data can be lost. **Must stay:** yes; reliability should improve.

## F3. Add orders: main entry modal ("เพิ่ม")
* **Behavior:** customer name with colour dot and "สลับสี" (new colour); number (2–3 digits); price; 12 type buttons; live preview of the rows that will be created; "เพิ่มลงรายการชุดนี้" / Enter stages them and refocuses the number field; staged list with per-row remove; "ล้างรายการชั่วคราว" clears staging; "ยืนยันและบันทึกข้อมูลทั้งหมด (n)" commits.
* **Dependencies:** `useMainStore` (`editNewOrder`, `stageCurrentOrder`, `commitStagedOrders`…), `calculatePreviewOrders`, `consolidateOrders`.
* **Known problems:** no number validation (B3); empty name allowed (B4); new colour per open creates a separate customer for an existing name (§3 of the logic map); large modal on phones with the preview list below the form; price `step=5` arrows are not useful on touch.
* **Since Milestone 4** (`src/components/entry/EntrySheet.tsx`, owner's decisions 2026-12-17): full screen on phones with an on-screen number pad pinned at the bottom (the phone keyboard no longer opens for number and price); recent customers as one-tap chips (most recent first); quick amounts 5 10 20 50 100; the type as 6 buttons plus a "ชุด (กลับเลข)" switch (the same 12 types); โต๊ด buttons are off for a 2-digit number; a line shows what will be added and its total; the "เพิ่ม" button shows how many entries are waiting; tablet: form and waiting list side by side; desktop: form, pad and list in three columns. Staging and "บันทึก" work as before. A hardware keyboard still types into the fields (Enter adds).
* **Risk:** **High** (core workflow, calculation entry point). **Must stay:** yes, including staging, rapid entry, and the 12 types.

## F4. Customer list and filter (home sidebar)
* **Behavior:** dropdown "กรองตามรายชื่อ" (all / one name); list of customer cards (colour dot, name). Tapping a name filters the table. Pencil icon renames inline (Enter saves, Escape cancels). "แก้ไข" opens the per-customer modal (F5).
* **Dependencies:** `uniqOrder`, `filterKeyword`, `updateCustomerName`.
* **Known problems:** the filter uses name only (B5); duplicate names produce duplicate React keys in the dropdown; no search box; no customer totals on the card.
* **Since Milestone 5** (owner's choice 2026-12-17: one list): the sidebar and the order list are merged into one customer list (`src/components/customers/CustomerList.tsx`). A search box (part of a name, case and extra spaces ignored) replaces the dropdown filter. Each card shows the name, number of entries, total, a "จ่ายแล้ว" / "ค้างจ่าย" badge and, once results are entered, "ถูก x บาท"; its numbers are listed underneath (tap to edit, as in F6) and can be hidden per card or all at once. Tapping the name opens the customer page (`CustomerSheet.tsx`): this round's totals and prize, the paid switch (same mark as the summary page's checkbox), "ดูบิล" (the same slip as on the summary page), "เพิ่ม/ลบเลข" (F5), rename (with a warning when the new name already exists, because the two customers are merged), the customer's lines in past rounds (up to 4), and "ลบรายการทั้งหมดของลูกค้านี้" with a confirmation and an 8-second "เลิกทำ". `filterKeyword` is still stored but no longer shown.
* **Unpaid earlier rounds (2026-12-17, owner's request):** a card shows "ค้างงวดก่อน x" when the customer has a closed round not marked paid (purchase total; prizes are not deducted). Customers who owe but have no orders this round are listed under "ค้างจากงวดก่อน" below the list; tapping one opens their page. On the customer page each past round's paid mark can be switched, and marking this round paid asks whether the old rounds were paid too ("รับครบ รวมยอดค้างด้วย" / "เฉพาะงวดนี้").
* **Risk:** Medium. **Must stay:** yes.

## F5. Per-customer order management ("แก้ไข" modal)
* **Behavior:** add orders for this customer directly (same 12 types), live preview, list of this customer's existing orders with per-row delete, "ยืนยันการแก้ไขข้อมูล" closes and recomputes totals.
* **Dependencies:** `addOrderForUser`, `removeOrder`, `makePreviewOrderForUser`.
* **Known problems:** cleared price stores `NaN` (B1, fixed in Milestone 2); empty number can be added (B2, fixed in Milestone 2).
* **Since Milestone 4:** same form and number pad as F3; a deleted order can be restored from the "เลิกทำ" bar for 8 seconds.
* **Risk:** **High**. **Must stay:** yes.

## F6. Order table (home)
* **Behavior:** columns ชื่อ, หมายเลข, บน, โต๊ด, ล่าง, รวม; customer colour on name; รวม shows the customer subtotal on the customer's last row; count of all orders in the heading; empty state.
* **Known problems:** heading count ignores the active filter; no virtualization (fine at current sizes).
* **Since Milestone 4:** one card per customer (name, number of entries, total) with columns เลข, บน, โต๊ด, ล่าง; no horizontal scrolling on phones. Tapping a row opens "แก้ไขเลข …": change บน/โต๊ด/ล่าง with the number pad, or delete; both can be undone from the "เลิกทำ" bar. Above the list, this round's totals: amount, entries, 2-digit / 3-digit, บน / โต๊ด / ล่าง.
* **Risk:** Low. **Must stay:** yes.

## F7. Start a new round ("เริ่มงวดใหม่", was "ลบทั้งหมด")
* **Behavior (since Milestone 2):** confirmation dialog, then the current round moves to history and an empty round starts (results empty, half-pay lists kept). History (`/history`, "ประวัติ" in the navigation) shows the newest 4 closed rounds with results, totals, commission, prizes, dealer balance and per-customer lines; a round can be reopened while the current round has no orders.
* **Baseline behavior:** cleared all orders locally and in the cloud, irreversibly.
* **Since 2026-12-17:** the paid marks of closed rounds can be changed from the customer page (the round itself stays read-only); the change syncs like any other and the history page's ค้างชำระ follows it.
* **Risk:** Medium (rounds older than 4 are dropped). **Must stay:** yes.

## F8. Summary table (`/summary`)
* **Behavior:** per customer: name, bill button, บน, โต๊ด, ล่าง, รวม, paid checkbox. The paid checkbox updates "ยอดรับปัจจุบัน" and "ค้างชำระ".
* **Known problems:** `min-width: 780px` table on phones; paid status was local-only (B8, fixed in Milestone 2); the "อัปเดตล่าสุด" badge shows page render time, not the sync time.
* **Since Milestone 6:** on phones one card per customer (total, บน/โต๊ด/ล่าง, "บิล", "จ่ายแล้ว" checkbox); from `sm` up the table, no longer wider than the screen; the heading shows "จ่ายแล้ว x/y คน".
* **Since 2026-12-17:** ticking "จ่ายแล้ว" for a customer who owes for an earlier round asks the same question as the customer page.
* **Risk:** Medium. **Must stay:** yes.

## F9. Bill slip and sharing
* **Behavior:** bill modal with a 720 px white slip: date/time, customer, item count, rows, บน/โต๊ด/ล่าง breakdown, grand total, optional PromptPay QR (toggle), thank-you footer. "แชร์สลิป" renders a JPEG and opens the native share sheet or downloads it.
* **Dependencies:** `html-to-image`, `qrcode.react`, `promptparse`, env `NEXT_PUBLIC_PROMPTPAY_ID`.
* **Known problems:** rows filtered by name only (B5); a "print" handler exists but no button uses it. Recent commits show rendering on iPad has been fragile, so slip markup should change only with device testing.
* **Since Milestone 6:** the on-screen preview is scaled down to fit narrow screens (`FitToWidth`, owner's choice); the slip markup and the share settings are unchanged. Checked: the image shared from a phone (preview at 0.51×) and from a desktop are identical, 2160 px wide (720 × 3).
* **Unpaid earlier rounds (2026-12-17, owner's choice):** the amount to pay and the QR include the customer's unpaid closed rounds, with lines "ยอดงวดนี้" and "ค้างงวดก่อน (ปิด …)" on the card; the table total stays this round's. A switch "รวมยอดค้างงวดก่อน x บาท" (on by default, shown only when something is owed) leaves them off.
* **Risk:** Medium-high (customer-facing, money). **Must stay:** yes, and the slip's visual design should be treated as frozen unless asked.
* **Redesigned 2026-12-17 (owner's request, after Milestone 7):** amount to pay and the PromptPay QR (280 px, error correction M) at the top, then the numbers in typing order with a total row. Image size unchanged. Restyled the same day: ivory page with a wave-rope watermark, pearl card with the amount (shrinks for long amounts) and the QR under it.

## F10. Settlement panel (สรุปการเงิน)
* **Behavior:** total, 20 % commission, amount to pay to / receive from the dealer, received, outstanding, prize total.
* **Known problems:** prize total is stale until `/payment` is visited (B6); 20 % is hard-coded.
* **Risk:** **High** (financial). **Must stay:** yes, same formulas.

## F11. Payout rates (`/rewards`, left)
* **Behavior:** shows the four **fixed** rates read-only (3 บน 550, 3 โต๊ด 100, 3 ล่าง 120, 2 บน/ล่าง 70), from `src/domain/rates.ts`. Until 2026-12-16 they were editable per device.
* **Known problems:** none since the rates became fixed. Changing a rate now needs a code change.
* **Risk:** Medium. **Must stay:** yes.

## F12. Half-pay numbers (`/rewards`, right)
* **Behavior:** two textareas (3-digit, 2-digit), numbers separated by spaces or newlines; all permutations become half-pay (see logic map §5.1). Shows today's date.
* **Known problems:** device-only; the permutation expansion is not explained in the UI.
* **Since Milestone 6:** the rules are explained on the page (half rate, เลขกลับ included, both lists apply to every bet type, a worked example computed with the real prize function); a preview lists every number that will pay half and flags entries that are not 2–3 digits; a change synced from another device appears without a reload.
* **Risk:** Medium. **Must stay:** yes, same expansion rule.

## F13. Draw results and winners (`/payment`)
* **Behavior:** enter 2 บน, 2 ล่าง, 3 บน, 3 ล่าง ×2; winners recomputed live; table of winners grouped by name with numbers and prize; total prize badge.
* **Known problems:** inputs are `type="text"` without `inputMode="numeric"` (no number pad on phones); results are device-only; `min-width: 600px` table.
* **Since Milestone 6** (owner's decisions 2026-12-17): menu label "ตรวจรางวัล". Results board after the official draw (`src/components/results/`): row "บน" shows รางวัลที่ 1 (6 digits, new stored field `firstPrize`) with 3 ตัวบน and 2 ตัวบน taken from its last digits; row "ล่าง" shows 3 ตัวล่าง ×2 (เลขท้าย 3 ตัว) and 2 ตัวล่าง (เลขท้าย 2 ตัว); no เลขหน้า. Typed with the on-screen pad (a full field moves to the next); digits only. Winners as cards (each number with its bet, "จ่ายครึ่ง" mark and prize; share button); heading counts people and entries; separate messages for "no results yet" and "no winners". This round's half-pay numbers are listed with a link to อัตราจ่าย. Prize rules unchanged.
* **Risk:** **High** (financial). **Must stay:** yes, same rules.

## F14. Congratulation slip and sharing
* **Behavior:** red/gold 760 px slip per winner with each winning number, bet label and prize, total; shared as JPEG.
* **Since Milestone 6:** preview scaled to fit, as F9; the shared image is unchanged (checked, 2280 px wide). Seen while checking, not changed (slip markup is frozen): in the shared image the "(บน) 20" and "(โต๊ด) 20" labels of one number overlap.
* **Redesigned 2026-12-17 (owner's request):** ivory page with a prize card whose finish follows the total prize (under 1,000 bronze, 1,000–9,999 silver, 10,000–99,999 sand gold, 100,000+ rosewood gold; `congratsTier.ts`), with an engraved SVG pattern and a soft layered shadow; bets shown as separate tags (the overlap above is gone); thanks and an invitation for next round. Image size unchanged.
* **Risk:** Medium. **Must stay:** yes; treat design as frozen unless asked.

## F15. Navigation
* **Since Milestone 3:** `AppShell`: bottom tab bar on phones, icon rail on tablets, sidebar on desktop; links (back button works), 5 destinations including ประวัติ; hidden on `/auth/*`.
* **Since Milestone 6:** "รางวัล" is now "อัตราจ่าย" and "จ่ายเงิน" is now "ตรวจรางวัล" (owner's choice); the addresses `/rewards` and `/payment` are unchanged.
* **Risk:** Low. **Must stay:** all destinations.

---

## Dead or unused code (candidates for removal, with approval)

| Item | Location |
|---|---|
| ~~`HomeClient` (an older copy of the home page)~~ | removed in Milestone 2 |
| `addOrder`, `editOrder`, `changeColor`, `setSummaryOrders`, `changeKeyword` store actions and the `filterKeyword` field (unused after Milestone 5; the field is kept so saved data keeps its shape) | [src/hooks/useMainStore.tsx](../../src/hooks/useMainStore.tsx) |
| ~~`deleteOrdersFromCloud`~~ | removed in Milestone 2 with `kvActions.ts` |
| `groupBy` | [src/utils/lotteryUtils.ts](../../src/utils/lotteryUtils.ts#L7) |
| `useDebounce` | [src/hooks/useDebounce.tsx](../../src/hooks/useDebounce.tsx) |
| ~~Duplicate `nPermute`~~ | removed in Milestone 1 |
| `handlePrint` (no button) | [BillDetailsModal.tsx](../../src/components/payment/BillDetailsModal.tsx#L28) |
| ~~`tailwind.config.ts`~~ | removed in Milestone 1 |
| `src/app/public/*.svg`, `public/*.svg` (template assets) | |
