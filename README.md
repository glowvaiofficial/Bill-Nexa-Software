# Bill Nexa Billing Software

Built by **Glowvai** ([glowvaiofficial/Bill-Nexa-Software](https://github.com/glowvaiofficial/Bill-Nexa-Software)).

A multi-tenant billing and operations platform for restaurants, cafes, kitchens and retail counters. Each outlet signs in with Google; its staff sign in with a personal link and PIN. It covers counter billing with GST, table QR and online ordering, a kitchen screen, cash drawer and shifts, stock and expiry, returns, loyalty, reports, thermal printing from the browser, and subscription billing.

Built with **Next.js 16** (App Router), **React 19**, **TypeScript**, **Tailwind CSS 3**, **Firebase** (Auth and Cloud Firestore, plus the Admin SDK on the server), **Razorpay** (prepaid plans), **Gemini** (menu photo import), and **WebBluetooth / WebUSB** ESC/POS printing.

Next.js 16 differs from older versions in places. Before changing framework code, read the matching guide in `node_modules/next/dist/docs/` (see `AGENTS.md`).

## Documentation

The full documentation is in [docs/](docs/README.md). Start with:

- [01 System architecture](docs/01_SYSTEM_ARCHITECTURE.md) and [47 Architecture overview](docs/47_ARCHITECTURE_OVERVIEW.md)
- [21 Security and Firestore rules](docs/21_SECURITY_AND_RULES.md) and [46 Permissions matrix](docs/46_PERMISSIONS_MATRIX.md)
- [44 Runbook](docs/44_RUNBOOK.md): setup, deploy, troubleshooting
- [48 Automated tests](docs/48_AUTOMATED_TESTS.md)
- [55 Audit and fixes, December 2026](docs/55_AUDIT_FIXES_2026-12.md): what changed, the deploy order, what is still open
- [43 Open items](docs/43_OPEN_ITEMS.md)

## Getting started

Requirements: Node.js 22, npm, a Firebase project with Firestore and Google sign-in enabled.

```bash
npm ci
cp .env.example .env     # then fill in the values (see the table below)
npm run dev              # http://localhost:3000 (use Chrome or Edge for Bluetooth and USB printing)
```

### Environment variables

Set these in `.env` locally and in the Vercel project settings for production. `.env` is git-ignored and must never be committed.

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `..._AUTH_DOMAIN`, `..._PROJECT_ID`, `..._STORAGE_BUCKET`, `..._MESSAGING_SENDER_ID`, `..._APP_ID`, `..._MEASUREMENT_ID` | Firebase in the browser |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Server routes (staff login, billing, table and online ordering, admin). The whole JSON as one value |
| `RAZOR_PAY_KEY`, `RAZOR_PAY_VALUE_SECRET` (or `RAZOR_PAY_VALUE`) | Razorpay key id and secret |
| `RAZORPAY_WEBHOOK_SECRET` | Verifying Razorpay webhooks |
| `CRON_SECRET` | The scheduled payment sync (`/api/billing/cron-sync`) |
| `GEMINI_API_KEY`, `GEMINI_API_KEY_1` to `_5` | Menu photo import |
| `NEXT_PUBLIC_SITE_URL` | Optional public base URL when a custom domain is connected (defaults to Vercel deployment URL) |

## Commands

| Command | What it does |
|---|---|
| `npm run dev` / `npm run build` / `npm start` | Develop, build, serve |
| `npm run lint` | ESLint (flat config). Errors fail it; style advice shows as warnings |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (Vitest). The emulator tests are skipped unless the emulators are running |
| `npm run test:rules` / `npm run test:emulators` | Firestore rules checks and route tests in the Firebase emulators (need Java and the Firebase CLI) |
| `npm run test:live` / `test:screens` / `test:menu` | Checks against the **deployed** site with temporary outlets (see [54](docs/54_TESTING_GUIDE.md)) |
| `npm run shots` | Regenerates the marketing screenshots |

See [48](docs/48_AUTOMATED_TESTS.md) for what each test covers.

## Deploying

1. Deploy the app: push to `main`, then `vercel --prod`.
2. Run the data scripts once: `node scripts/migrate-staff-secrets.mjs` and `node scripts/privacy-cleanup.mjs` (dry run first, then `--apply`).
3. Publish the Firestore rules: `firebase deploy --only firestore:rules`. **After** step 1, never before: older pages stop working under the new rules.

The details, and the reason for the order, are in [55](docs/55_AUDIT_FIXES_2026-12.md) and [44](docs/44_RUNBOOK.md). Platform owner only: set `is_super_admin: true` on your own `users/{uid}` document after your first sign-in to open `/admin2006`.

## Project layout

- `app/`: pages and API routes (`app/api/...`)
- `components/`: screens and shared UI
- `lib/`: business logic. Money lives in `lib/bill.ts`, `lib/refund.ts` and `lib/salesReport.ts`; the shared state in `lib/store.tsx`
- `firestore.rules`: the security boundary for browser access
- `scripts/`: one-off maintenance scripts
- `tests/`: unit tests, emulator tests and live checks
- `docs/`: documentation

## Hardware

Direct thermal printing over Bluetooth and USB supports common 58 mm and 80 mm ESC/POS printers. It is built to the ESC/POS standard but has not been validated on every model; see [23](docs/23_PRINTING_AND_RECEIPTS.md).
