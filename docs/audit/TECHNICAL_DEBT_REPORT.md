# Technical Debt Report

Audit date: 2026-12-16 · Baseline commit: `b9ca85d`

Severity: **Critical** = can lose or miscount money/data · **High** = blocks a stated goal · **Medium** = maintainability or UX cost · **Low** = cleanup.

## 1. Data integrity

| Sev | Item | Evidence | Suggested direction |
|---|---|---|---|
| Critical | Whole-list overwrite sync, last write wins across devices | `saveOrdersToCloud` does `SET key = JSON(all orders)` | Add a revision counter (compare-and-set via a small Lua script or `WATCH`), reject stale writes, re-fetch and merge by order `id` |
| Critical | Hydration replaces local orders without comparing | `hydrateCloud` | Compare revision/`lastSynced`; ask the user when both sides changed |
| Critical | Delete-all has no backup | `removeAllOrder` → sync `[]` | Before clearing, save a snapshot (e.g. `user_orders_backup:<email>:<ts>`) and offer an "export JSON" button |
| High | Paid status, rates, half-pay lists, results are device-only | `persist` only | Sync them under separate Redis keys (additive, backward-compatible) |
| High | No server-side validation of saved orders | `saveOrdersToCloud(orders: Order[])` trusts the client | Validate shape, number format, non-negative finite amounts, size limit |
| High | Input bugs B1–B4 (NaN price, empty number, unvalidated number, empty name) | see BUSINESS_LOGIC_MAP §8 | Validate at entry; needs owner approval because it changes what can be saved |
| Medium | `persist` has no `version`/`migrate`; stores transient flags | both stores | Add `version: 1`, `partialize`, and a no-op migrate before any shape change |

## 2. Architecture

| Sev | Item | Evidence |
|---|---|---|
| ~~High~~ | ~~Financial logic lives in components~~ **Prize and settlement moved to `src/domain/` in Milestone 1**; totals still live in the store | Prize maths in `payment/page.tsx` body; settlement in `AdminSummaryTable.tsx` |
| High | Duplicated logic | `nPermute` ×2; "merge + sort + derive customers" block ×4 in the store; filter + table ×2 (`HomeClient` vs `OrderTable`); delete modal ×2; type list ×2 |
| Medium | One 450-line store mixes domain logic, UI state (modals' form, preview, filter), and network sync | `useMainStore.tsx` |
| Medium | Derived state is stored and kept in sync by hand | `uniqOrder`, `summaryOrders`, `total`, `currentAmount`, `order.sum` |
| ~~Medium~~ | ~~`useCustomStore` hydration workaround (one store change late)~~ | **Removed in Milestone 4**: replaced by `useClientStore` (reads the store directly, `undefined` only during server render and hydration); every page shows its data within about 0.1–0.4 s |
| Medium | Prize total is pushed into a store from a page effect instead of being derived | `setAllWinOrders` in `/payment` |
| ~~Low~~ | ~~Customer identity (`name`+`color`) is implicit and used inconsistently~~ | **Resolved**: name only (Milestone 2); Milestone 5 builds the customer list and page from `src/domain/customers.ts` |
| Low | The bill's state and share logic was inside `SummaryTable` | **Moved in Milestone 5** to `useBillSheet` (unchanged), used by the summary table and the customer page; on the home page it loads only when a customer page opens |

## 3. Type safety

TypeScript `strict` is on and `tsc --noEmit` passes, but it is mostly bypassed:

* 84 uses of `any` (`(state: any) =>` selectors on almost every component, `el: any` rows, `session: any`, modal props typed `any`).
* `SummaryOrder` lacks `color`, so it is accessed via `(s as any).color`.
* Rates are strings parsed at use time; results are strings.
* Winner rows are untyped objects built by spreading.

## 4. Tooling and testing

| Sev | Item | Evidence |
|---|---|---|
| ~~High~~ | ~~No tests of any kind~~ **Resolved in Milestone 1** (Vitest, 86 tests) | |
| ~~High~~ | ~~Lint is broken~~ **Resolved in Milestone 1** (`eslint.config.mjs`, `npm run lint`) | `npm run lint` → `next lint` was removed in Next 16 ("Invalid project directory … \lint"); ESLint 9 cannot read `.eslintrc.json` (needs `eslint.config.mjs`) |
| ~~Medium~~ | ~~README is the create-next-app template~~ **Resolved in Milestone 7** (setup, env vars, commands, data safety; `docs/ARCHITECTURE.md`) | |
| Low | `allowJs: true` with no JS sources | `tsconfig.json` |

## 5. Dependencies

| Package | Version | Status | Recommendation |
|---|---|---|---|
| `@vercel/kv` | 3.0.0 | **unused**, deprecated (npm warns) | **Removed in Milestone 1** |
| `autoprefixer` | 10.4 | unused with Tailwind v4 (`@tailwindcss/postcss` handles prefixes) | **Removed in Milestone 1** |
| `daisyui` | 5.0.0-beta.7 | pre-release; only the `modal*` classes were used | **Removed in Milestone 3** (owner approved); modals use the native `<dialog>` `Sheet` component |
| `next-auth` | 5.0.0-beta.30 | beta, but v5 has no stable release; widely used | Keep, pin exact version |
| `next` 16.1.6 / `react` 19.0.0 | current major | supported combination | Keep; no blind upgrades |
| `tailwindcss` 4.0.5 | | `tailwind.config.ts` was v3 syntax and ignored | **Deleted in Milestone 1**; design tokens live in `globals.css` (Milestone 3) |
| `html-to-image`, `qrcode.react`, `promptparse`, `nanoid`, `lucide-react`, `zustand`, `@upstash/redis` | | in use | Keep |

## 6. Performance (measured baseline, see PROJECT_AUDIT §4)

| Sev | Item | Why it matters |
|---|---|---|
| Medium | Every keystroke in an entry field: recompute two previews, `set()` → `persist` serializes the **whole store** (including all orders) to `localStorage` | Input lag on low-end phones once the list grows |
| Medium | Prize computation re-runs on every render and expands all half-pay permutations once **per order** | O(orders × half-pay numbers); cheap now, avoidable |
| Low | Sort comparator calls `findIndex` per comparison; `summarize` uses `find` inside loops | O(n² ) at worst; only matters for very large lists |
| Low | Glass effect (`backdrop-filter: blur`) on many cards + fixed radial gradient | GPU cost on older phones while scrolling |
| Low | 7 font weights loaded (Mali ×6, Itim) with Thai subsets | First-load bytes |

No measurement shows a real performance problem today; these are noted so later work does not make them worse. Optimization should be driven by measurements on a phone with a realistic order count.

**Milestone 7 (measured on the built app, phone size, CPU slowed 4×, 300 and 1,000 orders; numbers in CHANGELOG):**

* Keystroke `persist`: measured at about 16 ms per change with 300 orders. **Left as is** (too small to justify a storage change). The real cost was elsewhere: every change of the cloud sync status rewrote the whole round history and order list in browser storage. **Resolved**: the sync status is no longer stored.
* Prize computation: **Resolved**, worked out once per change of orders or results.
* Sort and `summarize`: did not show up in the profiles. Left as is.
* Glass effect: not measurable in the headless browser; left as is.
* Found by profiling, not on the list above: opening a sheet (`showModal`) cost time in proportion to the page size (about 10,000 elements at 1,000 orders), rows were redrawn on every save, and a customer's history recomputed every past round. **Resolved** (`content-visibility` on customer cards, memoized rows, per-round cache).
* Still open, low: the first opening of the bill costs about 344 ms at 4× (frozen slip, first layout of its fonts).

## 7. UX / accessibility

| Sev | Item |
|---|---|
| ~~High~~ | ~~Tables have fixed min-widths (600–780 px) → horizontal scrolling on every phone~~ **Fixed**: home list (Milestone 4), `/summary` and `/payment` (Milestone 6) |
| ~~High~~ | ~~Draw-result inputs lack `inputMode="numeric"`~~ **Fixed in Milestone 6**: on-screen number pad, digits only |
| ~~High~~ | ~~Pinch-zoom disabled~~ **Fixed in Milestone 3** (viewport allows zoom) |
| ~~Medium~~ | ~~`<html lang="en">` for Thai content~~ **Fixed in Milestone 3** (`lang="th"`) |
| ~~Medium~~ | ~~Bottom nav uses `router.replace` on `<button>`s~~ **Fixed in Milestone 3**: navigation is links (`AppShell`), with back navigation and `aria-current` |
| ~~Medium~~ | ~~Single-order delete has no confirmation or undo~~ **Fixed in Milestone 4**: "เลิกทำ" for 8 s |
| ~~Medium~~ | ~~Existing orders cannot be edited~~ **Fixed in Milestone 4**: tap a row to change its amounts |
| Medium | Icon-only buttons lack accessible labels (`aria-label`). Milestone 3 added labels to the shell, sheets, sidebar, bill and paid controls; the rest follow in Milestones 4–6 |
| ~~Low~~ | ~~Nav labels are ambiguous~~ **Fixed in Milestone 6**: "อัตราจ่าย" and "ตรวจรางวัล" |
| Low | Visual styles repeated inline (≈ 40 near-identical class strings for cards, inputs, buttons) instead of components. Milestone 3 added `src/components/ui/` (Sheet, Button, IconButton, ConfirmDialog, PageHeader, EmptyState) and colour tokens; inputs and cards are next |
| ~~Low~~ | ~~(Found in Milestone 3) The bill slip is a fixed 720 px image, so on a phone it scrolls sideways~~ **Fixed in Milestone 6**: both slips' previews scale to fit; the shared images were checked identical from phone and desktop |
| Low | (Found in Milestone 6) In the shared congratulation slip, the bet labels of one number ("(บน) 20", "(โต๊ด) 20") overlap. Slip markup is frozen; needs owner approval and an iPad check to change |
| ~~Low~~ | ~~(Found in Milestone 3) `/payment` winners count counts entries, not people~~ **Fixed in Milestone 6**: "n คน · m รายการ" |
| ~~Medium~~ | ~~(Found in Milestone 3) `HalfPayTable` does not show changes synced from another device until reload~~ **Fixed in Milestone 6** |
| Low | (Found in Milestone 3) Two open tabs on one device each write their own copy to browser storage; the last one wins locally (cloud sync merges across devices) |

## 8. Security

| Sev | Item | Note |
|---|---|---|
| Medium | Whitelist hard-coded in source | Move to an env var (`ALLOWED_EMAILS`) so access changes don't need a code change |
| Medium | No validation or size limit on data written to Redis | A malformed client could store garbage that breaks every device on next load |
| ~~Low~~ | ~~Missing `/auth/error` page~~ | **Added in Milestone 3** |
| Low | Server errors are logged with `console.error` and a generic message is returned | Already safe; keep this pattern |
| Info | Server actions derive the Redis key from the session | Correct: no cross-user access |
| Info | `NEXT_PUBLIC_PROMPTPAY_ID` is in the client bundle | Intended: it is printed in the QR anyway |
| Info | No secrets are committed (`.env*` is ignored) | Verified |
