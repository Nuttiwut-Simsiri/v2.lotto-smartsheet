# Changelog

## Unreleased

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
