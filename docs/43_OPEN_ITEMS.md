# 43. Open Items

This is the list of what is still open, grouped by who has to act. Everything not listed here is built and deployed. Built does not mean verified on the live database or on printer hardware; see [45](45_TEST_CHECKLIST.md).

## Needs the owner or operator (outside the code)

1. **Deploy, migrate, then publish `firestore.rules`**, in that order. Rules do not deploy with the app, and the new rules close paths the older pages use. The steps (including `scripts/migrate-staff-secrets.mjs` and `scripts/privacy-cleanup.mjs`) are in [55](55_AUDIT_FIXES_2026-12.md).
2. **Set `FIREBASE_SERVICE_ACCOUNT_JSON`** on Vercel. Staff login links, online ordering, table ordering and sign-out-everywhere depend on it.
3. **Add a TTL policy** on `rate_limits.expires_at` in the Firebase console. See [49](49_RATE_LIMITS_AND_CONCURRENCY.md).
4. **Rotate exposed secrets.** Groq keys and the Google OAuth client secret were once in source code and remain in git history. A real personal UPI QR image was also committed (now removed from the tree, still in history). Create new keys, revoke the old ones, rotate anything in `.env` that has been shared, and decide whether to purge git history.
5. **Confirm the public contact number** in `components/site/siteConfig.ts`. It is used on the marketing site, the login help link and the suspended-account message. Change it if it is not the sales line you want.
6. **Confirm plan prices** on the pricing page before promoting the site.
7. **Confirm Google sign-in** is enabled and the domain is in Authorized domains.
8. **Set `is_super_admin: true`** on the platform owner's user document to open `/admin2006`.
9. **Run the test checklist** in [45](45_TEST_CHECKLIST.md) on the live site after the rules are published.
10. **WhatsApp Business API** credentials, for automatic sending from campaigns.
11. **Zomato and Swiggy partner API** credentials, for automatic order import. Until then, orders are entered by hand (see [39](39_AGGREGATOR_ORDERS.md)).

## Business decisions

12. **Price includes GST.** Today GST is added on top of menu prices. Whether menu prices should include GST changes how every bill is calculated. Needs a decision before billing changes.
13. **Per-item GST rates and HSN codes.** Today there is one rate per outlet. Needed for accurate GSTR-1 when items carry different rates.
14. **Manager PIN for refunds.** Voids can require a manager PIN (an outlet setting). Refunds check the role permission and are audited, but do not ask for a PIN.
15. **Cash float and variance rules.** Not built. The drawer shows the difference at close, but there is no allowed-variance rule or float target.
16. **Timezone and day-end time.** Reports use the device's date. An outlet that closes after midnight needs its own day-end time.

## Engineering, not started

17. **Offline mode** with sync when the connection returns. The largest remaining item. Until it exists, a dropped connection stops writes.
18. **Dependencies are clean today** (`npm audit --omit=dev`: none), using `firebase-admin` 14 (Node 22 or newer) and an override of `@grpc/grpc-js` to 1.14. Re-run `npm audit` after any dependency change; the override can be dropped when the Firebase web SDK ships a patched gRPC.
19. **Browser test suite** for page flows (for example Playwright against a test outlet). Only unit tests exist today.
20. **Hardware validation** with a real thermal printer and a real barcode scanner. Printing is built to ESC/POS but not yet proven on hardware.
21. **Historical reports for branches**, and scheduled cloud backups per outlet. The manual backup download exists.
23. **Staff PIN reset from Settings.** Staff PINs are set on the staff page; there is no owner button to reset one from Settings.
24. **Sign out staff devices.** Sign-out-everywhere covers the owner only. Staff are switched off from the staff page.

25. **Split printed kitchen tickets by station.** Kitchen and bar screens filter by station, but a printed KOT still lists every item.

## Recently closed

- The December 2026 audit fixes, and the second round that closed the table-session read, the photo reader cost controls, customer payments, loyalty and coupons on the server, stock rules, one site address and the remaining dependency advisories: open order creation closed, staff PIN hashes moved out of reach, staff management and refunds moved behind server routes, owners can no longer write billing fields, one tested bill calculation with server checks, voids that reverse everything, random receipt ids, transactional table sessions, the payment race, working sales reports, and a working lint. Full list in [55](55_AUDIT_FIXES_2026-12.md).

- Kitchen stations (kitchen and bar) with a station filter on the kitchen screen.
- Server-priced QR table orders.
- Menu items no longer flicker: the cloud is the only source, and nothing is seeded automatically.
- Settings split into Restaurant Profile and System Settings, with business preferences, data backup and sign-out-everywhere.
- Per-outlet UPI QR on bills and the table bill screen; pilot branding removed from shared screens.
- Rate limits on public endpoints; invoice numbers and stock deduction in transactions.
- Next.js 16 and React 19 upgrade, with the middleware file renamed to `proxy.ts`.
- Cloud sync for khata customers, employees, expenses, raw materials and cash entries.
- Dead code removed (landing components, NextAuth, Supabase, old Zomato page).
- Unit tests added (`npm test`).

## Security and payments (latest review)

- **Old receipts keep their short ids** and stay readable so sent links keep working. New receipts use random ids. Run `scripts/privacy-cleanup.mjs` to strip phone numbers from the old ones, and decide when to stop serving the old ids. See [51](51_SECURITY_AUDIT.md).
- **Items typed in at the till** can still be sold at any price by a role that can bill. Each one is audited and flagged at ₹500 or more, but not blocked.
- **Stock is counted only for items the owner tracks** (Items Stock) and for retail products. An item with no tracking never runs out.
- **Lint warnings** (about 300): mostly `any` types, plus state set inside effects and components defined inside components. Fix as files are touched.
- **Subscriptions page wording** and the 3-versus-4 filter choice need a final decision.
