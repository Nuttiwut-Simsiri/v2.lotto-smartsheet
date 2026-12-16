# Changelog

## Unreleased

### Fixed payout rates (owner decision, 2026-12-16)

**Changed (calculation input, approved)**
- Payout rates are fixed constants in `src/domain/rates.ts`: 3 บน 550, 3 โต๊ด 100, 3 ล่าง 120, 2 บน/ล่าง 70. `/payment` uses them instead of the per-device editable values, and the rates card on `/rewards` is read-only. The prize formula is unchanged.
- Tests in `src/domain/rates.test.ts` pin the values and the prize each one pays.

**Note**
- The old editable `rewards` value is still stored in each browser but ignored; it will be removed with a store version bump.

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
