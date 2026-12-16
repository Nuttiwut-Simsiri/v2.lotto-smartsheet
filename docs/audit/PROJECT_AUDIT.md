# Project Audit: Lotto Smartsheet v2.1.1

Audit date: 2026-12-16 · Baseline commit: `b9ca85d` (main, clean tree) · Milestone 0 (no production code changed)

Companion documents:
[FEATURE_INVENTORY.md](FEATURE_INVENTORY.md) ·
[BUSINESS_LOGIC_MAP.md](BUSINESS_LOGIC_MAP.md) ·
[DATA_MODEL_MAP.md](DATA_MODEL_MAP.md) ·
[TECHNICAL_DEBT_REPORT.md](TECHNICAL_DEBT_REPORT.md)

## 1. What the app is

A small, single-team tool (two whitelisted Google accounts) for recording lottery number purchases per customer, totalling them, marking who has paid, issuing bill slips with a PromptPay QR, entering the draw result, computing prizes with half-pay numbers, and settling with the dealer at a fixed 20 % commission.

Size: 39 TypeScript/TSX source files, ~3,600 lines, 21 commits (2026-01-31 → 2026-02-16).

Several assumptions in the refactoring brief do not match this codebase. The plan below is built on what exists:

| The brief assumes | Reality |
|---|---|
| A database and ORM, schemas, transactions | One Redis key per user holding a JSON array; everything else in `localStorage` |
| Customer records and purchase history | Customers are derived from orders (name + colour); no history or draw rounds |
| Payout tracking, date-range reports | Prizes are computed live and never stored; orders have only an entry timestamp |
| Existing tests to keep green | No tests exist |
| A screenshot of the current UI | None was attached; this audit is based on the source code |

> **Status after Milestone 1:** tests exist (`npm test`), lint works (`npm run lint`), prize and settlement maths live in `src/domain/`. Sections 4 and 5 describe the state *before* Milestone 1. See [CHANGELOG.md](../../CHANGELOG.md).

## 2. Technology stack

| Area | Finding |
|---|---|
| Framework | Next.js **16.1.6**, App Router, Turbopack dev; `src/proxy.ts` (Next 16 name for middleware) |
| UI runtime | React **19.0.0** |
| Language | TypeScript 5.7, `strict: true`, but 84 `any`s |
| Styling | Tailwind CSS **4.0.5** (CSS-first `@theme` in `globals.css`); DaisyUI **5.0.0-beta.7** used only for `<dialog>` modal classes; custom `.glass-card`; Thai fonts Mali + Itim via `next/font` |
| Icons | `lucide-react` |
| State | Zustand 5 with `persist` → `localStorage` (two stores) |
| Data / API | Server actions (`"use server"`) → Upstash Redis REST; no API routes except NextAuth |
| Auth | NextAuth **5.0.0-beta.30**, Google provider, hard-coded e-mail whitelist |
| Validation | None (client or server) |
| Data fetching / caching | Manual: hydrate on home mount, debounced 2 s full-list save |
| Images / sharing | `html-to-image` → JPEG → Web Share API; `qrcode.react` + `promptparse` for PromptPay |
| Tests | **None** |
| Lint | **Broken** (see §4) |
| Deployment | Vercel implied (README template, `.vercel` ignored); env vars: `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `NEXT_PUBLIC_PROMPTPAY_ID` |

## 3. Architecture today

```
app/page.tsx (server: auth())          app/summary, app/payment (client)      app/rewards (server shell)
   │                                        │                                     │
   ├─ CloudHydration ─► useMainStore ◄──────┤                                     ├─ RewardTable ─┐
   ├─ KeypadInput (entry modal) ─┘          ├─ SummaryTable ─► BillDetailsModal   └─ HalfPayTable ┤
   ├─ CustomerSidebar ─► UserOrdersConfig   ├─ AdminSummaryTable (settlement maths)                ▼
   └─ OrderTable                            └─ payment/page.tsx (prize maths) ───► useRewardnHPStore
                                                                                  (localStorage)
useMainStore ── persist ──► localStorage "mainStore"
     └── syncToCloud / hydrateCloud ──► server actions (kvActions.ts) ──► Upstash Redis "user_orders:<email>"
```

Every page is effectively client-rendered from `localStorage`. Business rules live in three places: `utils/lotteryUtils.ts` (entry, merge), the store (totals), and **component bodies** (prizes, settlement).

## 4. Baseline measurements (before any change)

Measured on this machine on 2026-12-16 after `npm ci` (Node 24.14.1, npm 11.19.1).

| Check | Result |
|---|---|
| `npm ci` | OK, 373 packages; warns `@vercel/kv` deprecated |
| `npx tsc --noEmit` | **Pass** (exit 0) |
| `npm run lint` | **Fails**: `next lint` no longer exists in Next 16 |
| `npx eslint src` | **Fails**: ESLint 9 requires `eslint.config.*`; `.eslintrc.json` is ignored |
| `next build` (placeholder env values, no secrets) | **Pass**: compiled in 5.1 s, ~16 s wall; 7 routes (`/` dynamic, others static) |
| Client JS (all chunks, all routes) | 730 KB raw / **226 KB gzip** |
| CSS | 86 KB raw / 16 KB gzip |
| Unit / integration / e2e tests | None exist |

Not measured: runtime metrics (load time, input latency, list rendering) on a phone or iPad. Signing in needs real OAuth credentials and a whitelisted account, which this audit did not use. These must be measured on a real device before claiming any performance change (proposed in Milestone 1).

## 5. Key findings

**Correctness and data (most important):**
1. Prize and settlement maths are embedded in components and have no tests. Any UI rewrite risks changing them silently. → Extract them unchanged and lock them with tests **before** touching the UI.
2. Cloud sync can lose data between devices (last write wins; hydration overwrites local; delete-all has no backup). See DATA_MODEL_MAP D1–D7.
3. Paid status, rates, half-pay lists and draw results are device-only.
4. Input edge cases can store `NaN` amounts, empty numbers, or orders that are excluded from totals (BUSINESS_LOGIC_MAP B1–B4).
5. Customer identity is name + colour, but some screens use name only (B5).

**UX (the brief's main goal):**
6. All four tables force horizontal scrolling on phones (fixed 600–780 px widths).
7. Entry happens in a very large modal; on a phone the live preview sits below the form, and the result inputs don't open the number pad.
8. No way to edit an existing order; single deletes have no confirmation or undo.
9. Zoom is disabled; `lang="en"` on Thai content; bottom nav breaks the back button.

**Maintainability:**
10. Duplicated logic (permutations ×2, merge-and-sort ×4, two copies of the home page), dead code, broken lint, no tests, template README.

## 6. Proposed implementation plan

The brief's milestone order puts the design system first. Because there are **no tests** and the financial maths lives inside components, I propose putting a safety net and the data-integrity fixes first. Each milestone ends with a report and waits for approval.

### Milestone 1: Safety net (no visible change)
* Add **Vitest** (one dev dependency) and `npm test`.
* Move prize maths (`payment/page.tsx`) and settlement maths (`AdminSummaryTable.tsx`) into pure functions in `src/domain/`, **character-for-character equivalent**, and call them from the same components.
* Characterization tests that pin current behavior, including the odd cases: all 12 entry types, permutations with repeated digits, leading zeros, merge keys, sort order, `sum` on last row, empty-name exclusion, half-pay permutation expansion, 2-digit bottom using the 2-digit rate, 3 ล่าง OR rule, top+tod double win, 2-digit โต๊ด never paying, `NaN` on a bad rate, settlement sign and labels.
* Fix lint (`eslint.config.mjs` flat config, `"lint": "eslint ."`).
* Remove unused `@vercel/kv` and `autoprefixer`; delete the ignored `tailwind.config.ts`.
* Record runtime baseline on a phone and iPad (with you, since sign-in is required).

### Milestone 2: Data integrity (needs your decisions)
* Snapshot to a backup key before "ลบทั้งหมด", plus "export JSON" / "restore".
* Revision-checked saves (reject stale writes, then re-fetch and merge by order `id`), so two devices can't erase each other's orders.
* Sync paid status, rates, half-pay lists and results under additional keys (additive; the existing `user_orders` format is unchanged).
* Server-side validation and a size limit on saved data.
* `persist` `version` + `partialize` (stop persisting transient fields).
* Fix B1–B6 and B8 **only those you approve**, each with a test showing before → after.

### Milestone 3: Design system and responsive shell
* Tokens (colour, type scale, spacing, radius, elevation) in `@theme`; reduced blur/gradients.
* Components: `Button`, `IconButton`, `Input`/`NumberInput`, `Segmented` (type picker), `Sheet` (bottom sheet on phone, dialog on tablet/desktop, native `<dialog>`), `Card`, `StatTile`, `DataList` (cards on phone, table on ≥ md), `EmptyState`, `ConfirmDialog`, `Toast` (with undo).
* Navigation: bottom tab bar on phones; side rail on tablet; sidebar on desktop; real `<Link>`s; clearer labels.
* Enable zoom, `lang="th"`, `aria-label`s, 44 px touch targets.
* Decide whether to keep DaisyUI (pin stable) or drop it.

### Milestone 4: Purchase entry
* Full-screen entry sheet on phones: customer picker (recent customers first, "same as last"), big number field with numeric pad and 2–3 digit validation, price with quick-amount chips, type as a segmented control, live preview and running totals visible without scrolling, staging list, sticky save bar.
* Edit an existing order (amounts) in place; delete with undo.
* Live summary: entries, total, by 2-digit / 3-digit, by บน / โต๊ด / ล่าง, all via the extracted domain functions.
* Tablet: form and staging list side by side.

### Milestone 5: Customers
* Search, customer cards with totals and paid badge, detail view (orders, bill, history in this round), rename, delete a customer's orders with confirmation. Resolve the name-vs-colour identity per your answer.

### Milestone 6: Summary, results, rates
* Mobile-first summary (cards on phone, table on desktop), paid toggle, settlement tiles always current (B6).
* Results entry with number pads; winners as cards; half-pay explanation in the UI.
* Bill and congratulation slips: **markup frozen**; only the surrounding modal changes, tested on iPad because of past rendering fixes.

### Milestone 7: Performance and final QA
* Only optimizations justified by Milestone 1's device measurements (likely: stop persisting on each keystroke, memoize prize computation).
* Playwright smoke tests at phone / iPad portrait / iPad landscape / desktop viewports (would be a second dev dependency; will ask first).
* Build, lint, type check, tests; README, architecture doc, changelog, final report.

## 7. Decisions needed before Milestone 1 ends

These are also listed in BUSINESS_LOGIC_MAP §9:

1. **Customer identity**: same name later via "เพิ่ม" → join the existing customer, or keep separate (current)?
2. **2-digit โต๊ด**: pay out (rate?), block at entry, or leave as is?
3. **Bug fixes B1–B6, B8, B9**: which may change behavior? (B9 was found while writing the Milestone 1 tests.)
4. **20 % commission**: keep hard-coded or make it a setting?
5. **Draw rounds/history**: wanted, or out of scope?
6. **Milestone order**: OK to do the safety net and data integrity (M1–M2) before the redesign (M3+)?
