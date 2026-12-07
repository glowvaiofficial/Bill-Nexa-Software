# 55. Audit and Fixes, December 2026

A full read of the code (about 45,000 lines, six reviewers each reading their own area) found security, money and reporting problems. This page records what was changed, how it was tested, what to deploy and in which order, and what is still open.

## Deploy order (important)

1. **Deploy the app** (`git push`, `vercel --prod`).
2. **Run the data scripts** (each is a dry run until you add `--apply`; both need `FIREBASE_SERVICE_ACCOUNT_JSON` in the environment or `.env`):
   - `node scripts/migrate-staff-secrets.mjs`: moves every staff PIN hash and login code off the `staff` documents into server-only collections.
   - `node scripts/privacy-cleanup.mjs`: removes phone numbers from old public receipts and converts old plaintext table tokens to hashes without ending live sessions.
3. **Publish the rules** (`firebase deploy --only firestore:rules`). The old staff page, Returns page and receipt writer stop working under the new rules, which is why the app goes first.
4. Tell any open browser tab to refresh once. The bill total check refuses a total worked out the old way and asks the cashier to refresh, and a guest's table screen opened before the update stops updating under the new rules until the page is reloaded.

The second round (below) also closes the public read of `table_sessions` and adds the `due_payments` collection and a stock-only update for dishes, all in the same rules file, so it follows the same order: app first, rules last.

## What changed

**Security and access**
- Anyone could create orders and kitchen tickets in any outlet with no sign-in: removed.
- Staff PIN hashes and login codes were readable by every staff session: moved to `staff_pins` / `staff_links`. PINs are hashed with scrypt and a per-person salt; old PINs keep working and are upgraded on the next sign-in.
- Staff are created, edited, paused and removed only through `app/api/staff/manage` (owner session). Pausing, removing or demoting someone revokes their sign-in, and every money route checks the staff record on each call.
- Staff sign-in has a three-strike lockout per person; the owner-device "Who is working?" screen checks PINs on the server.
- Owners could write their own billing and subscription fields: all of them are now server-only.
- Cross-outlet takeover of `opening_balances`, `loyalty` and `activity_days`: closed. Staff can no longer delete or rewrite orders, or change `upi_id` / `gstin`. The admin bootstrap now needs a verified Google sign-in.
- The plan is enforced on the server: an outlet whose trial or paid period ended cannot save new bills.
- Next.js updated to 16.5.0 to clear a critical advisory; `npm audit` now shows no critical issue.

**Money**
- One bill calculation (`lib/bill.ts`): GST on the price after discount, in whole paise, no negative charges. The POS screen, the cart, the saved order and the server all use it. The server recomputes every bill and refuses a mismatch, holds staff to menu prices, and never overwrites a saved bill.
- Refunds (`app/api/returns`) refund what was paid, with caps and audit. Voids reverse credit, cash, points, coupon, stock and table total.
- Cart overlay resets after each order; the cart clears when a bill is saved; credit sales charge the right customer.
- Public receipts use random ids and no phone number. Table ordering: transactional sessions, no add-items after the bill, one bill per sitting, table numbers validated.
- Payments: a paid payment can no longer be flipped back, a payment cannot extend a subscription twice, month-end dates no longer spill over. Outlet deletion now actually refuses an outlet with payment history.

**Reports**
- Sales reports use real periods (Last Month and Custom Range work), every card shows its real dates, GST and payment modes are real, tips are not counted twice, split bills are counted by their parts.
- The GSTR-1 button now makes a **B2CS draft** for one month, added up by rate, for your accountant to check. It is not a complete return.
- CSV exports (sales, admin, audit log) neutralise spreadsheet formulas.

**Project health**
- `npm run lint` works again (ESLint CLI, flat config, run by CI). There are 0 errors; about 480 style warnings remain as a backlog.
- Five unused dependencies removed. Docs and public-site claims corrected.

## Round 2: the open items, closed

- **Menu photo reader** (`app/api/extract-menu`): only the owner or a manager, active outlet, live plan; a limit per outlet (10 an hour, 30 a day) whatever token or address is used; photo size and type limits; at most 6 AI calls per request (was up to 48); the key goes in a header, no provider error text is returned; the answer is cleaned and capped (`lib/menuExtractGuard.ts`). A price like "Rs. 129.50" used to parse as nothing; fixed.
- **Table sessions are no longer public.** The guest screens ask `app/api/table/check-lock` every few seconds (`lib/useTableSession.ts`), which returns a session only to the guest whose token matches. The rules now let only the outlet read `table_sessions`.
- **One site address** (`SITE_URL` in `lib/constants.ts`) for printed QR codes and WhatsApp bill links, using `NEXT_PUBLIC_SITE_URL` or the Vercel deployment URL.
- **Customer payments (khata)**: `app/api/dues/settle` lowers the balance, writes a `due_payments` record (who, how, when) and puts cash into the drawer, in one transaction. Cashiers, managers and the owner only. The browser cannot write `due_payments`.
- **Loyalty, coupons and credit limits** are checked and saved by the server together with the bill: points are worked out by the server, cannot be spent twice or taken below zero, a coupon's use is counted atomically and refused when used up, paused or expired, and a cashier cannot take a customer past their credit limit (an owner or manager can).
- **Stock at the till and for guests** (`lib/stockRules.ts`): unavailable and sold-out items cannot be added to a bill, a bill lowers the stock of tracked dishes, and online and table orders check and take stock inside a transaction. Only items the owner chose to track (and retail products) are counted. Staff may change only the `stock` field of a dish.
- **Stock Report** is saved to the database, uses the real person's name, and its date filter works (it compared "Today" with a date string, so it was always empty).
- **Items typed in at the till** keep working but every one sold by staff is written to the audit log, and flagged for the owner at ₹500 or more.
- **Dependencies**: `firebase-admin` 14 and an override of `@grpc/grpc-js` to the patched 1.14: `npm audit` now shows no vulnerability at all in production dependencies.
- **Lint**: 105 unused imports removed; 0 errors and about 300 warnings (mostly `any` types) remain.

## How it was tested

| Suite | Command | Count |
|---|---|---|
| Unit tests | `npm test` | about 230 |
| Rules | `npm run test:rules` (emulator) | 105 checks |
| Routes: staff, bill, void, refund, plan lock, table, payments, deletion, photo reader, dues, loyalty, coupons, stock | `npm run test:emulators` (emulators) | 76 |

Several of these were run against the original code first to confirm they fail there.

## Still open

- Offline mode (a dropped connection stops writes) and printer hardware validation.
- About 300 lint warnings (mostly `any` types and React advice), kept as warnings so they do not block work.
- A page-level browser test suite for the workspace screens.
- Smaller items in [43](43_OPEN_ITEMS.md): refunds do not ask for a PIN, plan enforcement covers new bills only, a staff session's database access lasts up to an hour after a pause.
