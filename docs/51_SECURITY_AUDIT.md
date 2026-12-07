# Security

## 1. Who can do what

| Role | Can | Cannot |
|---|---|---|
| Visitor | See the public site; place an order at a table or online with an open outlet | Read any outlet's data, lists of anything |
| Guest at a table | Open a session, add items, request the bill, using a token only the guest's browser holds | Read other tables' tokens, change other tables |
| Customer with a receipt link | Open that one receipt by its random id (no phone number on it) | List receipts |
| Staff | Work the pages their role allows (`lib/staff.ts`); a cashier discounts up to the outlet limit | Read PIN hashes, delete or rewrite a saved bill, create a refund directly, open Settings or Staff Access |
| Manager | Menu, products, settings, approvals with their PIN | Create or edit staff, change `upi_id`, `gstin`, the discount limit or the permission matrix, change billing fields |
| Owner | Full outlet workspace; start and manage payments; manage staff | Set their own billing fields (server only); see other outlets |
| Super admin | Admin panel: all outlets, payments, billing overrides with reasons, audit log. The rules also let a super admin read and export an outlet's records for support | (admin actions are recorded) |

## 2. Protections in place

- **Authentication:** Google sign-in for owners; custom tokens for staff; every server route that changes data verifies the Firebase ID token.
- **Database rules:** deny by default. Lists are limited to the owning outlet. Billing, payment, PIN, approval, audit and return collections are written only by the server. Customer-facing reads are by id only. No unauthenticated writes exist. Rules are tested in the emulator (see [48](48_AUTOMATED_TESTS.md)).
- **Billing:** payments are confirmed with Razorpay's signature and by reading the link's status from Razorpay. The period is extended once per payment. Owners can't write billing fields from the browser.
- **Webhooks:** signed with a secret; events are recorded once.
- **Guest tokens:** random per session; only a hash is stored; checked on every guest action.
- **Customer ordering:** refused for outlets whose trial has ended and have no plan.
- **Rate limits:** on payment starts, status checks, the return page, admin billing changes and admin sweeps (configurable).
- **Admin:** super-admin only, with an idle sign-out and sign-out-everywhere. Every admin billing change needs a reason and is written to the audit log.
- **Secrets:** kept in server environment variables. The owner passcode that was exposed to browsers has been removed. Staff PIN hashes are scrypt with a per-person salt and live in a collection no browser can read.
- **Staff sessions:** pausing, removing or demoting a person revokes their sign-in, and every money route checks the staff record on each call. Three wrong PINs lock sign-in (and, separately, approvals) for five minutes.
- **Money:** the server re-adds every bill and refuses a mismatch, holds staff to menu prices, never overwrites a bill, enforces the plan, and does refunds and voids in one transaction with an audit record.
- **Dependencies:** no critical advisory in production dependencies (Next.js 16.5.0).

## 3. Audit results (latest)

- **API probe:** 11 protected POST routes, the scheduled sync, the webhook and the payment return all refuse unauthenticated calls. Pass.
- **Database probe:** anonymous lists of users, orders, customers, staff, expenses, cash drawer, billing records, admin audit, system, rate limits, menu, table sessions and receipts are refused. Pass.
- **Table flow:** a session opens, the stored record holds only a hash, wrong tokens are refused, the right token works. Pass.
- **Pages:** 96 public, workspace and admin pages were checked at desktop and phone widths, plus the table, track, staff, receipt and ordering pages. No page errors, no sideways scrolling, every page has content.

## 4. Open items

1. **Old receipts keep their short ids.** New receipts use random ids with no phone number. Old links keep working, so an old short id can still be tried. Run `scripts/privacy-cleanup.mjs` (removes the phone numbers), then decide when to stop serving the old ids.
2. **Guest table screens** now poll a server route that checks the table token (every few seconds) instead of listening live. Bills can no longer be read by guessing a table id.
3. **Plan enforcement** covers new bills (`pos/order`). Other write routes (refunds, voids, table actions) are not blocked for an expired outlet.
   **Staff Firestore access** lasts up to an hour after a person is paused (a Firebase token limit); the server routes stop at once.
   **Dependencies:** `npm audit --omit=dev` reports nothing (`firebase-admin` 14, `@grpc/grpc-js` overridden to 1.14).
4. **Some screens load once** rather than live. Reports and menu lookups refresh when reopened.

## 5. Reporting a problem

Stop the affected action, note the time and page, and contact the developer. Do not share keys or service-account files.
