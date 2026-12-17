# Lotto Smartsheet

A web app for a small lottery shop: record what each customer buys in a round (งวด), see totals, enter the draw results, find the winners and what to pay them, and share a bill or a congratulation slip as an image. It is built for phones and iPads first and also works on a desktop.

Data is kept in the browser and synced to an Upstash Redis database, so several devices signed in with the same account see the same round.

## Pages

| Address | Menu | What it is for |
| --- | --- |---|
| `/` | หน้าแรก | Add numbers with the on-screen pad, the customer list with search, each customer's page (paid, bill, past rounds) |
| `/summary` | สรุปยอด | Totals per customer, paid marks, bills, the settlement with the dealer (20 % commission) |
| `/rewards` | อัตราจ่าย | The fixed payout rates and this round's half-pay numbers (เลขจ่ายครึ่ง) |
| `/payment` | ตรวจรางวัล | Enter the results (รางวัลที่ 1, 3 ตัวล่าง ×2, 2 ตัวล่าง), the winners and the prize to pay |
| `/history` | ประวัติ | The last 4 closed rounds, read-only |

Sign-in is with Google; only the addresses listed in `src/auth.ts` may sign in.

## Setting up

Requirements: Node.js 22 or later, npm.

```bash
npm install
```

Create `.env.local` (it is ignored by git; never commit it):

| Variable | Needed for |
| --- | --- |
| `AUTH_SECRET` | Signing the session cookie (any long random string) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google sign-in |
| `AUTH_TRUST_HOST=true`, `NEXTAUTH_URL` | Running outside Vercel |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | The cloud database. `KV_REST_API_URL` and `KV_REST_API_TOKEN` are read as well. Names with any other prefix are not read. |
| `NEXT_PUBLIC_PROMPTPAY_ID` | The PromptPay QR code on the bill (it is printed on the bill, so it is not a secret) |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on <http://localhost:3000> |
| `npm run build`, `npm start` | Production build and server |
| `npm test` | Unit tests (Vitest); no network, no database |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run smoke` | Opens the built app in Chrome at phone, iPad and desktop sizes and checks the main tasks (see below) |
| `npm run test:upstash` | Checks the cloud functions against the real Upstash database (see below) |

### Smoke test

`scripts/smoke.mjs` drives the Chrome installed on the computer (no extra package). It signs in with a made-up address, loads sample data into the browser, and at four screen sizes checks that every page opens without errors or sideways scrolling, adds a number with the pad, enters รางวัลที่ 1 and checks the prize total (6,200 บาท for the sample), and marks a customer paid.

Run it against a local build that points at a placeholder database, so no real data is touched:

```bash
export UPSTASH_REDIS_REST_URL=https://placeholder.invalid UPSTASH_REDIS_REST_TOKEN=x
export AUTH_SECRET=smoke-only AUTH_TRUST_HOST=true NEXTAUTH_URL=http://localhost:3920
npm run build
npx next start -p 3920 &
BASE=http://localhost:3920 npm run smoke
```

It refuses to run against any address other than this computer. `CHROME_PATH` selects another browser; `SHOTS=<folder>` saves a screenshot of every page.

### Live database check

`npm run test:upstash` reads the database variables from `.env.local` and runs `src/actions/cloudActions.live.test.ts`. It writes only keys belonging to a made-up test address and deletes them at the end, also when a check fails. `npm test` always skips it.

## Data safety

- Each save carries the revision it was based on; a save based on an older revision is refused, and the app loads, merges and saves again. Two devices editing at the same time do not erase each other's numbers.
- Before the first save in the new format, the old order list is copied to a backup key once.
- "เริ่มงวดใหม่" moves the round to history (4 kept) instead of deleting it.
- The server checks the shape and size of everything it stores.

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/audit/DATA_MODEL_MAP.md](docs/audit/DATA_MODEL_MAP.md).

## Money rules

Payout rates are fixed: 3 ตัวบน 550, 3 ตัวโต๊ด 100, 3 ตัวล่าง 120, 2 ตัวบน and 2 ตัวล่าง 70 (per baht). 3 ตัวบน and 2 ตัวบน are the last 3 and 2 digits of รางวัลที่ 1. Half-pay numbers (and their permutations) pay half. The commission is 20 %. All of this lives in `src/domain/` and is covered by tests; [docs/audit/BUSINESS_LOGIC_MAP.md](docs/audit/BUSINESS_LOGIC_MAP.md) explains each rule.

## Changes

See [CHANGELOG.md](CHANGELOG.md).
