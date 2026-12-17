# Changelog

## Unreleased

### Bill slip in mist grey and jade, with a scallop pattern (owner's request 2026-12-17)

A user found the wave-rope lines behind the bill unattractive, and the owner wanted the bill not to look like the congratulation slip. Owner's pick from screenshots of several palettes and patterns: "T3 + P3".

**Changed**
- Bill colours: a light mist-grey page, jade green for headings, the amount and the top and bottom bars, a soft gold line around the QR. The card is plain pearl-grey. The congratulation slip keeps its ivory and maroon.
- Bill pattern: rows of faint half-discs with two inner arcs, every other row shifted, like fish scales, over the whole slip. It replaces the three wave ropes and the rope on the card.
- The pattern is drawn as plain SVG arcs (no SVG pattern reference or image background), the same kind of drawing as before, so the shared image comes out the same on iPhone/iPad. Checked by pressing the share button on a 2-number and a 25-number bill: the image matches the screen, and the pattern reaches the bottom of the long bill. Amounts, QR and the order of numbers are unchanged.

### App background as a plaster wall (owner's request 2026-12-17)

Owner's picks from screenshots of several options: light "B + G2", dark "N1" without a pattern.

**Changed**
- Light theme: a matte silver-white plaster wall, lit from the top left and shaded towards the bottom right, with a faint pattern of overlapping circles (petals) that fades out under the light. Cards, inputs and lines are neutral near-white instead of cream, so they sit on the grey wall; text colours are unchanged. The phone's browser bar colour follows the new wall.
- Dark theme: the same blue night colours on a dark plaster wall with a faint blue light at the top left; the blue/purple glow at the top is gone.
- The wall is one layer fixed behind the page, so the light and shadow stay put while scrolling (also on iPhone/iPad, where fixed page backgrounds are not supported). Plaster and circles are SVG drawn by the browser: no image files, no new library. The sign-in page keeps its own paper desk.

### Unpaid earlier rounds: reminders, paying later, on the bill (owner's request 2026-12-17)

Owner's choices: the amount owed for a round is its purchase total when not marked paid (prizes are not deducted, they are paid out separately); the bill and its QR include it; marking this round paid asks about the old rounds; customers who only owe from before are listed on the home page. Only the 4 rounds kept in history can be counted.

**Added**
- Home: a "ค้างงวดก่อน x" badge on the customer's card, and a "ค้างจากงวดก่อน" box for customers who owe but bought nothing this round (tap for their page).
- Customer page: a note with the amount owed; each past round's "จ่ายแล้ว" / "ค้างจ่าย" can be tapped to change it (before, history was view-only). A customer with no orders this round still gets a page with their past rounds.
- Marking a customer paid for this round, on the customer page or the summary page, asks "รับเงินยอดค้างงวดก่อนด้วยไหม?" when they owe: "รับครบ รวมยอดค้างด้วย" also marks the old rounds paid, "เฉพาะงวดนี้" only this round, closing changes nothing.
- Bill: "ยอดที่ต้องชำระ รวมยอดค้าง" with lines for this round and each unpaid round; the QR amount is the full total. A switch leaves the old rounds off. The numbers table and its total stay this round's.
- `src/domain/customers.ts` `pastDebts`, `debtorsOf`; `src/domain/workspace.ts` `setPaidInHistory`; tests, including a two-device merge of a paid mark on an old round. Smoke test: 40 new checks (badge, box, bill 50 + 60 = 110 and without, paying an old round, the question on the summary page).

**Unchanged:** this round's totals, settlement, prizes and payout rates; the cloud data format (paid marks of old rounds were already stored and merged).

### Sign-in page as a notebook (owner's request 2026-12-17)

**Changed**
- The sign-in page is drawn as a spiral notebook lying on a paper desk: grained paper background (warm in the light theme, dark at night), cream ruled page with a red margin and spiral rings, the title under a yellow highlighter, a ticked checklist (บันทึกรายการซื้อ / สรุปยอด / ตรวจรางวัล), a sticker-style Google button, and a pencil on the desk. The paper grain is SVG noise drawn by the browser: no image files, no new library. The Google sign-in, the allow-list note and the theme switch work as before. Checked at 375, 390 and 820 px wide in both themes.

### Congratulation card: name line fix (approved 2026-12-17)

**Fixed**
- The below vowel of "คุณ" (and any ุ ู in the name) was cut off on the prize card: the name line hides overflow so long names end with "…", and its tight line height clipped the vowel. The line is now taller with a little room below, and the name and date line up on their text baseline. Reported by the owner; checked in the shared image (silver and rosewood cards).

### Bill slip restyled (approved 2026-12-17)

**Changed**
- Bill slip in the same ivory and maroon style as the congratulation slip: a pearl card holding the amount and, under it, the PromptPay QR (260 px, white box with a gold border; payload unchanged), a banknote-style wave-rope watermark (different from the congratulation slip's rosette), a fine frame with corner gems, and a maroon band with "ขอให้โชคดี ถูกรางวัลงวดนี้นะคะ". Numbers still in typing order.
- The amount now has its own full-width line and shrinks for long numbers (`fitAmount.ts`, with tests), so "บาท" stays on the card: before, from about 6,000 baht it ran past the box (reported by the owner). Checked with 440, 31,800 (15 rows) and 1,250,000.
- The bill image is saved at JPEG quality 95% like the congratulation image (about 1–1.6 MB). Shared decorations moved to `slipArt.tsx`.

### Fixes from trying the preview (approved 2026-12-17)

**Fixed**
- Customer page went blank (only the colour dot and the close button) after closing a sheet opened from it: "เพิ่ม/ลบเลข" → "เสร็จสิ้น", cancelling "ลบรายการทั้งหมด", or closing the bill. React passes a dialog's close event on to the dialog around it, so the customer page took it as its own and forgot the customer while staying open. `Sheet` now reacts only to its own close. Present since Milestone 5; found by the owner on the local preview.
- Sharing a large image could hang with nothing happening: the bill and the congratulation share turned the picture into a file with `fetch()` on its data URL, which never finished for the ~6 MB congratulation image in Chrome (the bill, ~1 MB, was fine). They now decode it directly, and saving without the share sheet uses a temporary blob link instead of the long data URL (`src/utils/dataUrl.ts`, with tests). The congratulation image is saved at JPEG quality 95% instead of 100%: it looks the same and is about 1.2 MB instead of 4–5 MB.

**Added**
- Smoke test: opens a customer page, closes "เพิ่ม/ลบเลข" and a cancelled delete inside it, and checks the page still shows the customer (124 checks; the new ones failed before the fix).
- Test: a customer's numbers stay in the order they were typed (the bill lists them this way; unchanged behavior, now covered).

**Changed** (owner's request 2026-12-17: the slips were frozen until now)
- Bill slip redesigned for easy reading: customer and date, then the amount to pay with the PromptPay QR beside it (280 px, error correction M instead of H, so the squares are larger and scan more easily; same payment data), then the numbers in the order they were typed with บน / โต๊ด / ล่าง and a total row, then thanks. Without the QR the amount fills the box. Same image size (720 px × 3).
- Congratulation slip redesigned in an ivory and metal-card style (owner's reference, colours only, no names or logos): a prize card whose finish follows the total prize (under 1,000 bronze, 1,000–9,999 silver, 10,000–99,999 sand gold, 100,000 and up rosewood gold) with "LUCKY" / "CONGRATULATIONS" / "BIG WIN" / "JACKPOT", an engraved rosette pattern on the page and the card, a fine frame with corner gems and a soft shadow under the card, each winning number with its bets as separate tags (fixes the overlapping "(บน) 20 (โต๊ด) 20" seen in Milestone 6) and a "จ่ายครึ่ง" tag, thanks, an invitation to buy again next round. Same image size (760 px × 3). The pattern is drawn with SVG lines and the shadow with see-through layers (box-shadow has broken images on iPad before). Prizes are unchanged (`src/domain/prize.ts`).
- Both slips still avoid shadows, blur, text-shadow and letter-spacing on Thai text, which broke the image on iPad before.

### Milestone 7: Performance and final QA (approved 2026-12-17)

The owner's decisions (2026-12-17): a round has up to about 300 orders; the smoke test uses the Chrome already installed (no new package); the live database check may run with the shop's keys, touching only made-up test-address keys. No calculation, stored format or visible feature changed.

**Added**
- `npm run smoke` (`scripts/smoke.mjs`): opens the built app in Chrome at phone (390×844), iPad portrait (820×1180), iPad landscape (1180×820) and desktop (1440×900). It checks that every page opens with its heading, has no sideways scrolling or page errors, and that the main tasks work: add a number with the pad, enter รางวัลที่ 1 and get the right prize total, mark a customer paid. It runs only against this computer.
- README (replaces the create-next-app template): pages, setup, environment variables, commands, data safety, money rules. `docs/ARCHITECTURE.md`: folders, data flow, cloud sync, rules worth keeping.
- Live database check: รางวัลที่ 1 and the results taken from it survive a save and a load.
- Tests: the sync status does not rewrite the round history in browser storage; a customer's history gives the same answers when asked again.

**Changed** (each one was found by profiling, see Measured)
- Customer cards far below the screen are not laid out until scrolled near (`content-visibility`). Opening any sheet (`showModal`) cost time in proportion to the page size.
- List rows are drawn again only when their own order changes, not on every save.
- A customer's history works out each past round once, not again for every customer.
- The prize list is worked out once per change of orders or results, not on every page that shows it.
- The cloud sync status ("saving", "failed") lives only in the page session. Before, each change of it rewrote the whole round history and order list in browser storage. The stored data is the same; `isSyncing` was already not kept since Milestone 2.

**Measured** (built app, phone size, CPU slowed 4× in Chrome, worst event per tap or key; median of 3 runs of 5 at 300 orders plus 4 past rounds)

| Step | Before | After |
| --- | ---: | ---: |
| Open the entry sheet | 360 ms | 192 ms |
| Add to the pending list | 96 ms | 48 ms |
| Save (บันทึก) | 344 ms | 128 ms |
| Type a letter in search | 96–112 ms | 32–40 ms |
| Open a customer page | 368 ms | 208 ms |
| Paid switch (summary) | 80 ms | 72 ms |
| Open the bill | 344 ms | 344 ms |
| Number pad key, entry sheet | 48–56 ms | 40–48 ms |
| Number pad key, ตรวจรางวัล (last key, which finds the winners: 80 ms both) | 24 ms | 32 ms |
| Summary page load, main thread blocked | 100 ms | 65 ms |
| Home page load, main thread blocked | 84 ms | 91 ms |

- At 1,000 orders (single runs): open entry 808 → 240 ms, save 752 → 224 ms, search 240 → 56–64 ms, open customer 696 → 296 ms, home load blocked 1,076 → 258 ms.
- Server response for every page: 16–22 ms on this computer, before and after.
- JS downloaded per page: home +0.3 KB, summary +0.1 KB, the others unchanged.
- Differences of 8 ms are one step of the browser's timer, so they are within noise.

**Left as is**
- The first opening of the bill takes about 344 ms at 4× (25 ms after that): the browser lays out the slip and its fonts for the first time. The slip markup is frozen.
- Saving to browser storage on each key in the entry sheet costs about 16 ms at 4× with 300 orders. That is too small to justify changing how data is stored.

**Checked**
- Type check, lint and unit tests: 235 passed, 7 skipped (the live database checks, which `npm test` always skips).
- Smoke test: 108 of 108 checks passed at the four sizes.
- Live database (the shop's Upstash, test-address keys only, deleted afterwards and checked): 7 of 7 passed.
- Production build passes.

### Milestone 6: Summary, results, rates (approved 2026-12-17)

The owner's decisions (2026-12-17): results typed with the on-screen number pad; menu labels "อัตราจ่าย" and "ตรวจรางวัล"; slip previews scaled to fit the screen; results laid out after the official draw (the owner's picture, adapted): row "บน" from รางวัลที่ 1, whose last digits are 3 ตัวบน and 2 ตัวบน (000101 → 101 and 01); row "ล่าง" with เลขท้าย 3 ตัว ×2 and เลขท้าย 2 ตัว, no เลขหน้า; the 6-digit รางวัลที่ 1 is stored. The prize rules (`src/domain/prize.ts`) are unchanged.

**Added**
- Results board (`src/components/results/`): รางวัลที่ 1 as six balls with the first three dimmed and the last three marked; 3 ตัวบน, 2 ตัวบน, 3 ตัวล่าง ×2 and 2 ตัวล่าง as the largest figures. Tap a number and type on the pad; a full field moves to the next, and the first key after selecting a field starts it over. Hardware keyboard and paste work. A note appears while รางวัลที่ 1 has fewer than 6 digits (3 ตัวบน and 2 ตัวบน stay empty until then, so nothing wins on a half-typed number). The history page shows past results with the same board.
- Stored data: optional `firstPrize` in a round's results (additive; rounds saved before have none and show only the known last digits; `top3digit` and `top2digit` are still stored because the prize rules read them). Saved and synced like the other results.
- Winners as cards: each winning number with its bets, a "จ่ายครึ่ง" mark and its prize; "แชร์ความยินดี" per winner; the heading counts people and entries ("3 คน · 5 รายการ"); different messages for "no results yet" and "no winners".
- Half-pay explained on อัตราจ่าย: the rules in plain words, an example worked out with the real prize function, and a preview of every number that will pay half (เลขกลับ included), flagging entries that are not 2–3 digits. ตรวจรางวัล lists this round's half-pay numbers with a link.
- Summary page on phones: one card per customer (total, บน/โต๊ด/ล่าง, bill, paid checkbox); "จ่ายแล้ว x/y คน" in the heading.
- `FitToWidth`: the bill and congratulation slip previews shrink to the screen.
- Tests: รางวัลที่ 1 → 3 ตัวบน / 2 ตัวบน, through to the prize paid; sync and merge of the new field (another device's value is not lost); half-pay preview equals what the prize rules use (233 in total).

**Changed**
- Menu: "รางวัล" → "อัตราจ่าย", "จ่ายเงิน" → "ตรวจรางวัล" (same addresses). Page title "ตรวจรางวัล".
- 2 ตัวบน is no longer typed separately: it is always the last 2 digits of รางวัลที่ 1, and 3 ตัวบน its last 3.
- Result fields take digits only (before, any character could be typed; such a value never matched).
- The summary table no longer needs sideways scrolling on tablets.
- Half-pay lists follow changes synced from another device without a reload (bug found in Milestone 3).
- Workspace merge: a field missing on one side counts as empty, so a round saved before `firstPrize` existed does not erase one entered on another device.
- "แชร์ความยินดี" button is orange again in the dark theme (the Milestone 4 retune had turned it blue).

**Checked**
- Shared images: the bill (2160 px wide) and the congratulation slip (2280 px) saved from a phone, where the preview is scaled to about half, are pixel-identical to the ones saved from a desktop.
- Seen, not changed (slip markup is frozen): in the shared congratulation slip, the labels "(บน) 20" and "(โต๊ด) 20" of one number overlap.

**Measured** (JS downloaded on open, phone size, cache off; Milestone 5 measured the same way)
- Home +0.5 KB, summary +0.9 KB, ตรวจรางวัล +3.0 KB (board and pad), อัตราจ่าย +1.9 KB, history +1.5 KB.

### Milestone 5: Customers (approved 2026-12-17)

The owner's decisions (2026-12-17): one customer list on the home page instead of the name list and the order list; the customer page has the paid switch, the bill, past rounds and "delete all this customer's orders". No calculation changed: totals are sums of the order amounts, prizes come from the existing prize rules, and the paid mark is the same one the summary page sets.

**Added**
- Customer list (`src/components/customers/CustomerList.tsx`): search by part of a name; one card per customer with number of entries, total, "จ่ายแล้ว" / "ค้างจ่าย", and "ถูก x บาท" once results are entered; numbers listed underneath (tap to edit, as in Milestone 4), hidden per card or all at once ("ย่อทั้งหมด"). Desktop: two columns.
- Customer page (`CustomerSheet.tsx`, opened from the customer's name): this round's total, entries, บน / โต๊ด / ล่าง and prize; paid switch; "ดูบิล"; "เพิ่ม/ลบเลข" (the existing per-customer sheet); rename; past rounds (date, entries, total, prize, paid); "ลบรายการทั้งหมดของลูกค้านี้" with a confirmation and an 8-second "เลิกทำ" that puts the orders and the paid mark back.
- Store: `removeCustomerOrders(name)` and `setCustomerPaid(name, paid)` (the summary checkbox now goes through it).
- `src/domain/customers.ts`: customer totals, search matching, a customer's past rounds (from `roundReport`, so the figures match the history page).
- Tests: customers domain, delete-all with undo, paid by name (212 in total).

**Changed**
- Home page: the left name list with the "กรองตามรายชื่อ" dropdown is replaced by the search box; the separate order list is merged into the customer cards. Rename moved from the pencil icon to the customer page; renaming onto an existing name now shows that the two customers will be merged (before, it merged without a warning).
- The bill's code moved from `SummaryTable` to `useBillSheet` unchanged (same slip, same image settings); on the home page it loads only when a customer page is opened.

**Removed**
- `CustomerSidebar.tsx`, `OrderTable.tsx`.

**Measured** (production build, phone size, local server, cache off; M4 measured the same way)
- JS downloaded on open: home 155.4 → 161.4 KB (the customer list and page, and the prize rules for the "ถูก" badge); other pages +1.3 to 1.5 KB. The bill (about 50 KB raw) downloads only when a customer page is opened.

### Milestone 4: Purchase entry (approved 2026-12-17)

The owner's decisions (2026-12-17): an on-screen number pad; the bet type as 6 buttons plus a "ชุด (กลับเลข)" switch; quick amounts 5 10 20 50 100. No calculation changed: entries still go through `calculatePreviewOrders`, `validateNewOrder` and the store's staging, merging and totals.

**Added**
- Entry sheet (`src/components/entry/`):
  - full screen on phones, with number, price, the "what will be added" line and the number pad pinned at the bottom, so typing a number and pressing "เพิ่ม" never needs scrolling;
  - recent customers as one-tap chips, most recent first;
  - quick amounts and the 6 type buttons with the ชุด switch (they produce the same 12 type strings; a test checks this);
  - tablet: form and waiting list side by side; desktop: three columns.
- Edit an order in place: tap a row on the home list to change บน / โต๊ด / ล่าง, or delete it. Checks: whole baht, not negative, at least one amount above 0; a 2-digit number cannot get a new or larger โต๊ด (an old row that already has one keeps it).
- Undo: after an edit or a delete, a "เลิกทำ" bar for 8 seconds. Undoing a delete puts the row back where it was, with the customer's paid mark if the delete had dropped it.
- This round's totals above the home list: amount, entries, 2-digit / 3-digit, บน / โต๊ด / ล่าง (`src/domain/totals.ts`).
- The "เพิ่ม" button shows how many entries are waiting to be saved.
- Tests: number pad, type mapping, totals, recent customers, edit checks, edit/delete/undo in the store, the undo bar (201 in total).

**Changed**
- Home order list: one card per customer (name, number of entries, total) instead of one wide table; no sideways scrolling on phones. The "รวม" column is replaced by the total in each customer's header.
- The per-customer "แก้ไข" sheet uses the same form and number pad; its delete can be undone; the number field now starts empty when it opens.
- Number field accepts digits only (at most 3) as you type; price is whole baht, at most 6 digits (999,999). Before, other characters could be typed and were refused at "เพิ่ม".
- With no type chosen yet, "บน" is shown selected (the app already treated it as บน).
- "ล้างรายการชั่วคราว" is now "ล้างทั้งหมด" above the waiting list. The sheet's "ยกเลิก" button is gone: the close button does the same (waiting entries are kept, as before).
- `useCustomStore` replaced by `useClientStore` on every page (it showed data one store change late).
- Dark theme retuned (owner's feedback 2026-12-17: layers blended together and it felt dull; keep the blue buttons). Deep blue-tinted background with clearly lighter cards, card borders and a soft shadow, a blue-violet glow at the top of the page, gradient page-header icons and main buttons, a coloured "ยอดรวม" tile, customer card headers tinted with the customer's colour, and a highlight behind the active tab on phones. All text still meets WCAG AA contrast. The light theme is unchanged (checked pixel by pixel against the previous screenshots).

**Removed**
- `KeypadInput.tsx`, `NumberRow.tsx`, `useCustomStore.tsx`.

**Measured** (same method as Milestone 3)
- Client JS 229 → 232 KB gzip; CSS unchanged (10 KB gzip).
- Time until each page shows its stored figures (production build, phone size, local server): home 0.36 s, summary 0.19 s, payment 0.12 s, history 0.11 s.

### Milestone 3: Design system and responsive shell (approved 2026-12-17)

The owner's decisions (2026-12-17): remove DaisyUI; dark theme plus a light "paper" theme with a toggle. No calculation or stored data changed.

**Added**
- Design tokens in `src/app/globals.css`: colours for both themes as CSS variables (`bg-canvas`, `bg-surface`, `text-ink`, `text-ink-2/3/4`, `accent`, `success`, `danger`, `warning`, `info`, ...), radius and shadow tokens. Every text colour was checked at 4.5:1 contrast or better on every surface, in both themes.
- Theme toggle (sun/moon) in the top bar and on the sign-in page. The choice is saved per device; dark is the default. A small script in `<head>` applies it before the first paint, so there is no flash.
- `AppShell` navigation: bottom tab bar on phones, an icon rail on iPad, a sidebar on desktop; top bar with sync status, theme toggle and profile. Navigation items are links (back button works) and mark the current page. A "ข้ามไปเนื้อหา" skip link.
- UI components in `src/components/ui/`: `Sheet` (native `<dialog>`: bottom sheet on phones, centred panel on larger screens; Esc and backdrop close it; page scroll locked while open), `Button`, `IconButton` (44 px, label required), `ConfirmDialog`, `PageHeader`, `EmptyState`.
- `/auth/error` page: a denied account sees "บัญชีนี้ไม่ได้รับอนุญาต" instead of a 404.

**Changed**
- All dialogs (entry, edit customer's orders, new round, bill, congratulation) use `Sheet`; `/history` asks with `ConfirmDialog` instead of the browser's `confirm()`.
- Every page uses the tokens and `PageHeader`; raw palette colours remain only in the bill and congratulation slips, which are images and keep their fixed colours.
- Customer colours stay the same hue; in the light theme the text is darkened so it stays readable.
- Thai text: removed upper-case and letter-spacing styles (they split Thai words), `font-black` → `font-bold`, text smaller than 12 px raised to 12 px.
- Touch targets of at least 44 px for icon buttons, the paid checkbox, delete buttons and the bill button; accessible labels on them.
- `<html lang="th">`; pinch-zoom is allowed again.
- Mali font: weights 400–700 only (200 and 300 were not used).
- Sign-in page redesigned; the security claims that did not describe the app ("AES-256-GCM", "Encrypted Node") were removed.
- Wording: the edit sheet's button "ยืนยันการแก้ไขข้อมูล" is now "เสร็จสิ้น" (same action: recalculate and close); on phones the entry sheet's "ล้างรายการชั่วคราว" button reads "ล้างรายการ".
- The root layout reads the session, so every route is now rendered on request (no static pages).

**Fixed**
- Home: the order table appeared about 4.7 s after load (after the first sync attempt) because `useCustomStore` re-read the store only on its next change; it now appears at about 0.25 s.
- Home: the customer list was empty after loading saved data until an order was added (`summarize()` now rebuilds it).
- `/summary`: the time badge rendered `new Date()` on the server and the client, which caused two hydration errors; it now shows the last sync time.
- `AdminSummaryTable`: row tints built with `color.replace('text', 'bg')` were never generated by Tailwind; explicit classes now.

**Removed**
- `daisyui` (owner approved) and `BottomNavbar`.

**Measured** (production build, all chunks, gzip level 9; baseline from `docs/audit/PROJECT_AUDIT.md`)
- CSS 86 KB raw / 16 KB gzip → 51 KB / 10 KB.
- Client JS 226 KB gzip → 229 KB gzip (+3 KB: shell and UI components).

### Milestone 2: Data integrity and rounds (approved 2026-12-16)

The owner's decisions: one name = one customer; no 2-digit โต๊ด; fix bugs B1–B9; commission fixed at 20 %; keep a short round history. See `docs/audit/BUSINESS_LOGIC_MAP.md` §0, §8, §9.

**Changed (approved)**
- Customers are identified by name only (trimmed), on every screen. The same name entered again joins the existing customer, with that customer's colour. Renaming onto an existing name merges the customers; the result is paid only if both were (B5, B9).
- Entry checks in both modals: name required, number 2 or 3 digits, price above 0, no โต๊ด for 2-digit numbers. The add button is disabled and the reason is shown (B1, B2, B3, B4, B7).
- An empty draw result never matches (B2).
- `/summary` computes the prize total itself instead of reading a value stored by `/payment` (B6).
- Paid marks are stored per customer name and synced (B8).
- Data saved by the previous version is upgraded on load: same-name customers merged, empty names become "ไม่ระบุชื่อ" and are now counted in totals (B4), `NaN` amounts become 0 (they already counted as 0).
- "ลบทั้งหมด" is now "เริ่มงวดใหม่": the round is kept in history instead of deleted. Draw results start empty; half-pay lists are kept.
- Cloud sync rewritten (`src/sync/cloudSync.ts`, `src/actions/cloudActions.ts`): the whole round syncs (orders, paid marks, results, half-pay) plus history; saves carry a revision, and a save made from another device in between is merged instead of overwritten; nothing is saved before a load succeeds; sync runs on every page.
- Cloud format: new keys `lotto:workspace:<email>` and `lotto:workspace-rev:<email>`. The old `user_orders:<email>` is read when no workspace exists, is copied once to `user_orders_backup_v1:<email>` before the first save, and keeps receiving the current orders so a rollback to the previous version still works.

**Added**
- `/history` page ("ประวัติ" in the bottom bar): the newest 4 closed rounds with results, totals, commission, prizes, dealer balance and per-customer lines; a round can be reopened while the current round has no orders.
- Domain modules `orders.ts`, `entry.ts`, `workspace.ts`, `roundReport.ts`, and tests (177 in total), including differential tests against the original store code and random tests of the merge rules.

**Fixed**
- Security: `src/proxy.ts` let every page through when Auth.js had a configuration error (for example an untrusted host), because the error object made `!!req.auth` true. It now requires `req.auth.user`. Data was not exposed: the server actions check the session separately.

**Removed**
- `kvActions.ts` (including the unused `deleteOrdersFromCloud`), `CloudHydration`, the delete-all modal, and the unused `HomeClient` component.
- Stored `rewards` and `allWinOrders` (store version 1).

### Fixed payout rates (owner decision, 2026-12-16)

**Changed (calculation input, approved)**
- Payout rates are fixed constants in `src/domain/rates.ts`: 3 บน 550, 3 โต๊ด 100, 3 ล่าง 120, 2 บน/ล่าง 70. `/payment` uses them instead of the per-device editable values, and the rates card on `/rewards` is read-only. The prize formula is unchanged.
- Tests in `src/domain/rates.test.ts` pin the values and the prize each one pays.

**Note**
- The old editable `rewards` value was removed from browser storage in Milestone 2.

### Milestone 1: Safety net (no change to calculations or visible behavior)

**Added**
- Vitest test runner (`npm test`, `npm run test:watch`) and 86 tests:
  - characterization tests for order entry (all 12 types), permutations, leading zeros, duplicate merging, sort order, per-customer totals, paid status, renaming, delete-all, cloud sync and hydration, including today's known bugs (B1, B2, B4, B8, B9);
  - rule-by-rule tests for prizes (2/3 ตัว บน/ล่าง/โต๊ด, half-pay permutations) and settlement;
  - differential tests that compare the extracted prize and settlement code with a verbatim copy of the original code (`src/test/legacy/`) on 5,000 random inputs each.
- `src/domain/prize.ts` and `src/domain/settlement.ts`: the prize and settlement maths, moved out of `src/app/payment/page.tsx` and `src/components/admin/AdminSummaryTable.tsx` without changing them.
- `npm run typecheck`.
- `eslint.config.mjs` (flat config equivalent of the old `.eslintrc.json`); `npm run lint` now runs `eslint .`.
- Audit documents in `docs/audit/`.

**Changed**
- `src/app/payment/page.tsx` and `AdminSummaryTable.tsx` call the domain modules; the duplicate `nPermute` in the payment page is gone.
- Tailwind now scans only `src/app` and `src/components` for class names, so docs, tests and plain TypeScript can't add CSS. Result: 5 unused DaisyUI `.join` rules (no element uses that class) are no longer emitted; all other CSS is identical to before.
- `BillSlip`: date/time captured with a lazy `useState` instead of `useMemo([])` (same once-per-mount behavior; fixes a React Compiler lint error).
- `NumberRow`: added a `displayName` (lint).
- `package.json` `overrides` pin Tailwind's `lightningcss` (1.29.1) and `postcss` (8.5.1) to the versions it used before, because Vitest's Vite needs newer ones.

**Removed**
- Unused dependencies `@vercel/kv` (deprecated) and `autoprefixer`.
- `tailwind.config.ts` (v3 format; Tailwind v4 never read it) and `.eslintrc.json` (replaced).
