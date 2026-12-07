# 19. Change Log & Work Record

This is the single record of what was changed in the audit-and-fix pass, why, and what still needs a human action. Commits referenced are on `origin/main`.

---

## 1. Security & Authentication

**Before**: two parallel Google sign-in systems (NextAuth + Firebase Auth), a fake localStorage email/password login that accepted any password for unknown accounts, a client-side PIN (`2006`) guarding `/admin2006`, hardcoded OAuth and NextAuth secrets in `lib/auth.ts`, and Firestore rules that allowed anyone to read and write everything.

**Changed**:
- Sign-in is Firebase Auth with Google only (`lib/firebase.ts`, `app/login/page.tsx`, `app/register/page.tsx`). Signing up is signing in; the first sign-in creates the outlet profile.
- Removed the fake login, the demo login, and the NextAuth dependency. Dead files are inert stubs, safe to delete by hand.
- Hardcoded secrets removed from source. Firebase config now requires `NEXT_PUBLIC_FIREBASE_*` env vars and fails loudly if missing.
- `firestore.rules` rewritten: orders, cash drawer, customers, and menu writes require `request.auth.uid == owner_id`. `users` docs are self-only, with a super-admin override. The one public exception is QR-ordered orders (`source: 'qr_order'`).
- `/admin2006` requires a signed-in user whose own `users/{uid}` document has `is_super_admin: true`. The PIN is gone.
- Firebase error codes are now shown on failed sign-in (`lib/authErrors.ts`), instead of a generic message.

**Still needs a human**: publish `firestore.rules` in the Firebase console; enable the Google provider and add the Vercel domain under Authorized domains; set `is_super_admin` on your own user document; rotate the OAuth secret that existed in git history before this work.

## 2. Printing & Receipts

**Before**: the default paper width was 80mm but the settings labels were wrong; 72mm was silently treated as 80mm; hardware print failures only logged to the console; receipts printed a hardcoded pilot restaurant name and UPI ID; the hardware bill omitted address, phone, and FSSAI; its totals ignored tax, tips, and extra charges; long item names were truncated.

**Changed**:
- Hardware print failures show a visible error toast with the copy count that succeeded (`ReceiptModal.tsx`, `KOTModal.tsx`, `lib/directPrinter.ts`).
- Paper widths are distinct: 58mm = 32 columns, 72mm = 42, 80mm and model names = 48 (`getMaxChars` in `lib/escpos.ts`).
- Default paper width is 80mm. Settings labels corrected.
- The hardware bill now mirrors the on-screen receipt: outlet name, address, phone, FSSAI; subtotal from items; GST, discount, extra charges, tips; grand total. Long item names wrap.
- Receipt pages and the QR-ordering pages show the outlet's own name, phone, FSSAI, and UPI ID instead of hardcoded values.

**Limitations**: the browser-print fallback uses the on-screen layout, not the ESC/POS layout. The Web USB device picker shows all USB devices, not just printers. A saved paper width is per browser, so each outlet's device must be set to 80mm once.

**Not verified**: physical printout. Print one test bill and one KOT and compare.

## 3. Architecture & Multi-Tenancy

**Before**: the customer QR-ordering flow was hardcoded to tenant `'hfc'`, so two outlets' "Table 3" shared the same Firestore documents. The menu was local-only React state, so the QR page never showed an outlet's real menu. Orders were written to one collection and read from a subcollection nothing wrote to. Two admin actions (plan change, freeze) only updated a dead localStorage key. Supabase was installed but unused. A client-side Anthropic API key path existed.

**Changed**:
- QR codes carry the outlet's uid: `/table/{n}?r={uid}`. Table sessions use `{uid}_{n}` document IDs. Menu reads filter by `owner_id`.
- Menu categories and items sync to Firestore with `owner_id` (real-time listener, first-time seeding from the starter menu).
- Orders sync from the top-level `orders` collection filtered by `owner_id`.
- Plan change and freeze write to the outlet's `users/{uid}` document.
- Settings profile edits write to Firestore, so the sidebar and receipts see them.
- Settings reset functions only touch the signed-in outlet's documents.
- Removed Supabase and the client-side Anthropic key path. Tesseract.js OCR remains as the last-resort fallback.

**Known limitations**: raw materials, expenses, customers, employees, and manual cash entries are still per-browser localStorage (no cross-device sync). `table_sessions` and `receipts` are public by design (guests have no login). Branch switching is disabled. Workspace impersonation is disabled (needs a Firebase Admin service account).

## 4. Deployment

- Commits pushed to `origin/main`: the full overhaul (`f8c9de9`), the error-message fix, and the printer layout fix.
- Production: https://hfc-billing-software.vercel.app (Vercel project `hfc-billing-software`).
- Build verified with `tsc --noEmit` and `next build`, both locally and on Vercel.
- The Vercel project must have the `NEXT_PUBLIC_FIREBASE_*` variables set. `.env` is not deployed.

## 5. Known open issues (not fixed)

- **Next.js 14.2.15** has published advisories, including a critical one. The fix is a major-version upgrade (to 16.x), which needs a regression pass. Not done.
- **Firestore rules are not live** until published manually (section 1).
- **Dead files** `lib/auth.ts`, `components/providers/SessionProvider.tsx`, `types/next-auth.d.ts`, and the `[...nextauth]` route are inert stubs; delete them by hand.
- **No automated tests** exist in the repo.

---

## 6. Marketing Website

- Rebuilt the public site in the HFC brand colours (red and charcoal, from the logo) with five routes: home, features, printing, pricing, and about. Shared header and footer are in `components/site/`.
- Removed invented claims from the old page: customer and bill counts, a star rating, named testimonials, a "0.05 second" print claim, and plan limits the code does not enforce.
- Pricing figures are placeholders pending the business's confirmation (see docs/16 section 6).
- Added the new public routes to `PUBLIC_ROUTES` in `AppShell.tsx`. Without this, signed-out visitors were redirected to login from those pages.
- Documented in docs/16. The old `components/landing/` files are unused and can be deleted by hand.

---

## 7. Later Fixes and Public Pages

- **Menu photo extraction** (`app/api/extract-menu/route.ts`, `lib/extractMenu.ts`): now uses Gemini 2.5 Flash with up to six keys (`GEMINI_API_KEY`, `_1` to `_5`). Keys with the `AQ.` prefix are accepted. The retired Groq vision path and the hardcoded Groq keys in source were removed. The browser shows the server's real error message. Tested live with a sample image.
- **Login and register**: back-to-homepage link, page titles, spinner while signing in, trust line with the help number and FSSAI number.
- **Homepage**: "Free to start" line under the hero, FAQ, floating WhatsApp button on all public pages.
- **Public pages**: correct titles for every marketing page. Site-wide title and description no longer make unverified claims ("India's Fastest", "0.05s").
- **Contact** (`/contact`): public page in the marketing style. The form opens WhatsApp with the details filled in. Nothing is stored on the site.
- **Marketing** (`/marketing`): remains an app page behind sign-in. Its fake coupon codes were replaced with a placeholder, because coupons are not applied to bills.

**Not done, and why**
- Enquiries are not stored or emailed. That needs a decision on where they should go.
- Public stats, testimonials, comparison tables and ROI figures are not published. There is no verified source for them.
- Files replaced earlier (`components/landing/*`, `lib/menuAI.ts`, the NextAuth stubs) still exist. They can't be deleted from this environment.
- Firebase authorised domains and the Google provider must be confirmed in the Firebase console.


---

## 8. Hardening, Settings and Clean-Up (this stage)

- **Platform upgrade:** Next.js 15 with React 19. `firebase-admin` stays on 12.7; version 14 cannot load on Vercel (ESM dependency). The production audit has no critical findings.
- **Rate limits** on staff login, online ordering, table ordering and sign-out-everywhere, stored in Firestore (`lib/rateLimit.ts`). See [49](49_RATE_LIMITS_AND_CONCURRENCY.md).
- **Server pricing:** online orders and QR table rounds are priced from the outlet's menu on the server. Browser prices are ignored.
- **Transactions:** invoice numbers (per-outlet counter), batch stock and ingredient stock on sale.
- **Online ordering rules:** browsers can no longer create online orders directly; the server route does it.
- **Menu sync:** the cloud is the only source. Empty means empty; nothing is seeded automatically. The starter menu comes only from Load Sample Menu.
- **Kitchen stations:** kitchen or bar per dish; tickets carry the station per line; the kitchen screen filters by station.
- **Settings:** split into Restaurant Profile and System Settings. Added business preferences (discount cap, service charge, footer, GSTIN toggle, UPI ID, loyalty, invoice prefix, online and table switches, alert thresholds), data backup download, and sign-out-everywhere.
- **Pilot branding removed** from shared screens and fallbacks. Each outlet's own name, phone, FSSAI, GSTIN and UPI ID are used. The pilot payment image is gone.
- **Documentation:** feature documents 02 to 15 rewritten; 21, 24, 43, 44, 45 and 47 rewritten; 48 and 49 added.
- **Unit tests:** `npm test` with Vitest, 11 tests (coupons, PIN hashing, role access, receipt footer and width).
- **Fixed:** loyalty points were never earned because two phone-number regexes had lost their backslashes; QR table rounds trusted browser prices; menu items flickered on the menu dashboard.

**Not verified in this stage:** nothing from this stage has been run against the live database or on printer hardware. See [45](45_TEST_CHECKLIST.md).


## 9. Next.js 16

- Upgraded to Next.js 16 (Turbopack). The build failed on a malformed CSS variable in `app/globals.css`, which is fixed.
- `middleware.ts` renamed to `proxy.ts`, as Next 16 requires. Behaviour unchanged: the file only passes requests through.
- `firebase-admin` 14 was tried again on Next 16 and failed on Vercel with the same ESM error, so it is reverted to 12.7.0.
- Production audit: no critical findings; the remaining high and moderate findings are in the Firebase packages (see [43](43_OPEN_ITEMS.md)).

## 10. One Name and One Bill

- **Outlet name everywhere.** The POS receipt, KOT (screen, browser and hardware), sidebar, header, dashboard, QR cards, guest welcome, menu and table screens, and the bill tracker all show the owner's name from Restaurant Profile. The built-in name is used only when the owner has not set one.
- **WhatsApp bill is the saved order.** "Send WhatsApp Bill & Order" saves the order first, then builds the message from that saved order, so its number, invoice, items and totals match the POS bill and Order History. The message opens with the owner's name, address, phone and GSTIN, and ends with the receipt link and the UPI ID when set.
- **GST in the cart total**, as in the saved order.
- **Digital receipt and KOT** show the owner's details, with no fallback to another outlet.

## 11. Payments, trial, security and documentation (latest)

- **Billing moved to prepaid months.** Owners pay once for 1, 3, 6 or 12 months through Razorpay payment links. Payments extend the paid period, and nothing is charged again without a new payment. Recurring autopay is no longer offered. See [BILLING_SETUP](BILLING_SETUP.md) and [53](53_BILLING_AND_TABLE_ARCHITECTURE.md).
- **Trial from registration.** The 7-day trial starts when the account is created, not at setup. Locked outlets see the pop-up, and customers can't place new orders with them.
- **Every payment outcome is recorded:** waiting, failed tries with the reason, partly paid, paid, expired and cancelled. Owners can cancel a waiting payment. The sync runs from the webhook, the return page, the owner's page, the admin panel, GitHub Actions every five minutes, and Vercel daily.
- **Admin panel:** Payments and Security tabs; Subscriptions with its own filters; billing overrides need a reason and are audited; phone menu lists every tab; outlet panel scrolls on phones and closes with Escape.
- **Security:** table tokens stored as hashes; table sessions and receipts can no longer be listed by anyone; receipts can only be changed by their outlet; the unused owner passcode removed from the environment.
- **Live checks:** the full set is listed in [54](54_TESTING_GUIDE.md). Known open items are in [51](51_SECURITY_AUDIT.md) and [43](43_OPEN_ITEMS.md).
