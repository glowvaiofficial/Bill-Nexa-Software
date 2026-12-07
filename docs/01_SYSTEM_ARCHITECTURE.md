# 01. System Architecture

## Overview

HFC Billing Software is a multi-outlet point-of-sale app. The front end is a Next.js 16 App Router application (React 19) in which almost every screen is a client page. It reads and writes Cloud Firestore directly through the Firebase client SDK, and a small set of server routes handle the work that must not run in the browser: pricing for guest orders, staff login, sign-out everywhere, and menu photo reading.

## Technology

| Layer | Technology | Where |
|---|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19 | `app/`, `next.config.js` |
| Styling | Tailwind CSS, Lucide icons | `tailwind.config.js`, components |
| State | One React context with live Firestore listeners | `lib/store.tsx` |
| Database | Cloud Firestore | `lib/firebase.ts`, `firestore.rules` |
| Sign-in | Firebase Auth: Google for owners, custom tokens for staff | `lib/firebase.ts`, `app/api/staff-login` |
| Server admin | `firebase-admin` 12.7 (pinned; version 14 cannot load on Vercel, see [43](43_OPEN_ITEMS.md)) | `lib/firebaseAdmin.ts` |
| Printing | ESC/POS bytes over Web Bluetooth or WebUSB | `lib/escpos.ts`, `lib/directPrinter.ts` |
| Menu photo reading | Google Gemini (server-side key) | `app/api/extract-menu` |
| Hosting | Vercel, project `hfc-billing-software` | `vercel --prod --yes` |

## Sync model

- Lists (orders, menu, stock, customers, cash, expenses, employees, raw materials, and others) are subscribed with `onSnapshot`, filtered by the outlet's `owner_id`. Every device for an outlet sees the same data.
- Writes go straight to Firestore. Where two devices could change the same number (invoice numbers, batch stock, ingredient stock), the write runs inside a Firestore transaction. See [49](49_RATE_LIMITS_AND_CONCURRENCY.md).
- Staff sessions carry the outlet id in their token, so they read the same outlet data as the owner.

## Server routes (`app/api/`)

| Route | Purpose | Auth |
|---|---|---|
| `staff-login` | Turns a staff login link and PIN into a sign-in token | Public, rate-limited |
| `online-order` | Places a guest order from the public order page; prices it from the outlet's menu | Public, rate-limited |
| `table/create-session`, `add-items`, `request-bill`, `release-table`, `check-lock` | QR dine-in flow; `add-items` prices every line from the menu | Public, rate-limited |
| `revoke-sessions` | Signs the owner out of all devices | Owner ID token |
| `extract-menu` | Reads a menu photo with Gemini | Signed-in owner |

Every public route is limited through [lib/rateLimit.ts](../lib/rateLimit.ts).

## Security boundary

The Firestore rules are the boundary. The app's route guard (`components/layout/AppShell.tsx`) hides pages from signed-out visitors for convenience only. The full rules are described in [21 Security and Firestore Rules](21_SECURITY_AND_RULES.md).

## Code map

- Request proxy: `proxy.ts` (formerly `middleware.ts`). It passes requests through; access checks live in the pages and the rules.

- Pages: `app/`
- Shared UI: `components/` (`layout`, `pos`, `table`, `settings`, `site`)
- Logic: `lib/` (store, Firebase, printing, coupons, staff, rate limits)
- Types: `types/index.ts`
- Rules: `firestore.rules`
- Unit tests: `tests/` (run with `npm test`)
- Documentation: `docs/`

## Known structural limits

- The POS calculates totals in the browser. Server pricing exists only for guest orders.
- The owner's branch list on the Settings page is stored in the browser, not in the cloud.
- Offline use is not supported. A dropped connection stops live updates and writes.
