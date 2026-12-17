# Architecture

How the app is put together, for whoever changes it next. For what each feature does see [audit/FEATURE_INVENTORY.md](audit/FEATURE_INVENTORY.md); for the money rules see [audit/BUSINESS_LOGIC_MAP.md](audit/BUSINESS_LOGIC_MAP.md); for stored data see [audit/DATA_MODEL_MAP.md](audit/DATA_MODEL_MAP.md).

## Stack

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Zustand 5 for state, Auth.js (next-auth 5) with Google, Upstash Redis through server actions, Vitest for tests. No UI kit: the components in `src/components/ui/` and the colour tokens in `src/app/globals.css` are the design system.

## Folders

| Folder | Contents |
| --- | --- |
| `src/domain/` | All money and data rules as plain functions, with tests next to them. No React, no browser. |
| `src/hooks/` | The Zustand stores (browser state, saved to `localStorage`) and small hooks |
| `src/sync/` | Cloud sync: when to load and save, and merging two devices' changes |
| `src/actions/` | Server actions that read and write Redis (the only code that talks to the database) |
| `src/app/` | Pages (one folder per address), the layout, global CSS |
| `src/components/` | Screens' parts, grouped by page or task; `ui/` holds the shared building blocks |
| `scripts/` | `smoke.mjs`, the browser smoke test |
| `docs/audit/` | The audit from Milestone 0, kept up to date |

## Rules worth keeping

**Money maths only in `src/domain/`.** Prize (`prize.ts`), settlement and commission (`settlement.ts`), totals (`totals.ts`, `orders.ts`), fixed rates (`rates.ts`), results from รางวัลที่ 1 (`results.ts`), half-pay numbers (`halfPay.ts`), one round's report (`roundReport.ts`). Components call these; they do not add up money themselves. Every rule has tests; a change to a rule needs the owner's approval and a test showing before and after.

**Stores hold what is entered; figures are worked out where they are shown.** For example the prize total is computed from the orders and results (`usePrizeTotal`), not stored, so every page shows the same, current figure.

**The browser copy is the working copy.** Each store is persisted to `localStorage` (`mainStore`, `Reward&HPNumbers`, `rounds`, with a version number and a migration). Things that only describe the current page session (sync status, "loaded") are not persisted; the sync status has its own store, `useSyncStatus`, because every change to a persisted store rewrites that store in full.

**Reading stores during the first render:** server-rendered pages cannot see `localStorage`. `useClientStore(store, selector)` returns `undefined` until the browser copy is loaded; screens show nothing (not "empty") until then.

## Cloud sync

`src/sync/cloudSync.ts`, started on every signed-in page by `components/common/CloudSync.tsx`.

1. On start and whenever the page becomes visible again: load the workspace (current round and history) and its revision.
2. If this device changed something since its last sync, merge three ways (last synced copy, this device, the cloud) with `mergeWorkspace` in `domain/workspace.ts`; otherwise take the cloud copy.
3. Two seconds after the last edit (and when the page is hidden), save with the revision it was based on. The server refuses a save based on an older revision; the client then loads, merges and tries again (up to 3 times).

The server side (`actions/cloudActions.ts`) validates the shape, limits the size (900 kB), and does the compare-and-set in one Redis script. The first save in this format copies the old order list to a backup key once, and keeps the old key updated for older app versions.

## Screens

- `components/layout/AppShell.tsx`: bottom tab bar on phones, side menu from tablet size up; header with sync status, theme switch, profile.
- Sheets (`components/ui/Sheet.tsx`) use the native `<dialog>`: bottom sheet on phones, centred on larger screens.
- Number entry uses the on-screen `NumberPad`, so the phone keyboard never covers the form.
- Bill and congratulation slips (`components/payment/*Slip.tsx`) are rendered to JPEG with `html-to-image` for sharing. Their markup is frozen (it was tuned for iPad rendering); `FitToWidth` only scales the preview.
- Themes: dark and a light "paper" theme, as CSS variables on `[data-theme]` in `globals.css`.

## Performance notes (Milestone 7)

Measured with a phone-sized window and the CPU slowed down 4×, with 300 orders (the shop's usual size) and 1,000 (headroom):

- Long customer lists use `.offscreen-skip` (CSS `content-visibility: auto`): the browser skips cards that are off screen. Opening a sheet used to recalculate every card first.
- Number rows in the customer list are memoized and take plain values, so saving one order does not rebuild every row.
- Past rounds' reports are worked out once per round (`customerHistory`), and the prize list is shared by every screen that shows it (`usePrizeTotal`).
- Sync status is not persisted (see above).

The measuring scripts are not part of the app; the method and the numbers are in the changelog.

## Tests

- `npm test`: domain rules, stores, sync and merge (against an in-memory cloud), server actions (against an in-memory Redis).
- `npm run test:upstash`: the server actions against the real Upstash, on keys of a made-up address that are deleted afterwards.
- `npm run smoke`: the built app in Chrome at four screen sizes (see the README).
