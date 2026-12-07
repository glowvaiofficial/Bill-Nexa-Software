# 48. Automated Tests

## Three kinds of test

| Kind | Where | Needs | Run with |
|---|---|---|---|
| Unit tests | `tests/*.test.ts` | nothing | `npm test` |
| Emulator tests | `tests/*.emulator.test.ts` | Java and the Firebase emulators | `firebase emulators:exec` (below) |
| Live checks | `tests/live/*.mjs` | the deployed site, a service account | `npm run test:live` (see [54](54_TESTING_GUIDE.md)) |

Plus `npm run lint` and `npm run typecheck`. CI runs lint, type check, unit tests and the build on every push.

## Unit tests (about 230)

They check logic that must not drift and run in a few seconds.

| File | Checks |
|---|---|
| `stock-rules.test.ts`, `menu-extract-guard.test.ts` | When an item may be sold; photo upload limits and menu clean-up |
| `bill.test.ts` | The one bill calculation: GST after discount, paise rounding, no negative charges, CGST + SGST adding to the tax |
| `refund.test.ts` | Refunds equal what was paid; caps; rounding remainders |
| `sales-report.test.ts` | Report periods and boundaries, summaries, tips, payment and channel totals, the chart, CSV formula safety, the GSTR-1 draft |
| `pin-hash.test.ts` | PIN hashing (new salted format, old format still verifies, constant-time compare) |
| `table-session.test.ts` | Table number rules, stale sessions, token fields removed |
| `receipt-doc.test.ts` | Random receipt ids; no phone number on the public receipt |
| `prepaid.test.ts`, `billing.test.ts`, `billing-access.test.ts`, `payment-status.test.ts`, `account-status.test.ts` | Plans, prices, month arithmetic, signatures, access and account states |
| `theft-pin.test.ts`, `theft-policy.test.ts`, `exception-engine.test.ts`, `alert-settings.test.ts`, `live-alerts.test.ts` | PIN lockout state machine, approval policy, alerts |
| `staff-permissions.test.ts`, `staff-and-receipts.test.ts` | Roles and permissions, page access, thermal receipts |
| `coupons.test.ts`, `whatsapp.test.ts`, `print-style.test.ts`, `thermal.test.ts`, `outlet-*.test.ts` | Coupons, WhatsApp bill text, printing, outlet profile rules |

## Emulator tests

These run the real route code and the real `firestore.rules` against local emulators, so they can check rules, transactions, tokens and money paths that unit tests cannot. Requirements: Java and the Firebase CLI (`npm i -g firebase-tools`). The emulator ports are in `firebase.json`.

```bash
npm run test:rules       # Firestore rules: about 105 allow / deny cases (tests/rules/firestore-rules.mjs)
npm run test:emulators   # the route tests below, in one emulator run
```

| File | Covers |
|---|---|
| `tests/rules/firestore-rules.mjs` | Who may read and write what: no unauthenticated writes, staff limits, billing fields, cross-outlet takeover, staff and PIN collections, receipts, returns, the admin bootstrap |
| `staff-api.emulator.test.ts` | Staff create, sign-in, lockout, PIN reset, pause and demote, migration |
| `billing-api.emulator.test.ts` | Bill totals and price checks, the plan lock, voids reversing everything, refunds |
| `table-payments.emulator.test.ts` | Guest table flow, the payment sync race, outlet deletion |
| `more-api.emulator.test.ts` | The menu photo reader's guards, customer payments, loyalty / coupon / credit-limit handling, guest stock, till-item audit |

The route tests are ordinary Vitest files that skip themselves unless the emulators are running, so `npm test` stays fast. Change `firestore.rules` and the rules script together, and run `npm run test:rules` before publishing.

On Windows the emulator can stay running after a run. If a later run says the port is taken, stop the Java process listening on 8080 or 9099.

## What is not covered

- Page layout and clicks (there is no browser test suite for the workspace screens).
- Printing to real hardware. See [23](23_PRINTING_AND_RECEIPTS.md).
- The live Razorpay account (the live checks cover it).

## Adding a test

1. Pure logic: put `<thing>.test.ts` in `tests/` and import from `@/lib/...`. No network.
2. Anything that touches Firestore or a route: write it as an emulator test and guard it with `describe.skipIf(!emulated)` like the existing files.
3. Run `npm run lint`, `npm run typecheck` and `npm test`. All must pass before a commit.
