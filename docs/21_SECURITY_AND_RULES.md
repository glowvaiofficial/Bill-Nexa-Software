# 21. Security and Firestore Rules

## What it does

The Firestore rules in [firestore.rules](../firestore.rules) are the security boundary for everything a browser reads or writes. Server routes that use the admin SDK bypass the rules, so each carries its own checks (section "Server-side checks"). Pages also hide features by role, but that is convenience only.

Rules are tested against the Firestore emulator; see [48](48_AUTOMATED_TESTS.md) and [55](55_AUDIT_FIXES_2026-12.md).

## Identities

| Identity | How it is established | Token fields |
|---|---|---|
| Outlet owner | Google sign-in | none; the uid is the outlet id |
| Staff member | personal login link and PIN, through `app/api/staff-login` | `owner_id`, `role`, `staff_id`, `name` |
| Super admin | Google sign-in and `users/{uid}.is_super_admin == true` | none |
| Group owner | Google sign-in, for a branch that has linked to them | none |
| Guest | no sign-in (QR table, online order page, receipt link) | none |

## Rule helpers

- `isSignedIn()`: a user is signed in.
- `isOwner(ownerId)`: the signed-in uid is the outlet, or the token's `owner_id` is the outlet, and the account is active.
- `isStaffSession()`: the token carries a `staff_id`. Used to keep owner-only actions away from staff, **including staff managers**.
- `isManager()`: the owner (no `owner_id` claim), or a staff token whose role is owner or manager.
- `isSuperAdmin()`: the user's document has `is_super_admin == true`.
- `isBootstrapSuperAdminEmail()`: two named addresses may set the super-admin flag on first sign-in, **only** with a verified email and a Google sign-in.
- `isGroupOwnerOf(ownerId)`: a `branch_links` record names the signed-in uid as group owner of that outlet.

## Rules by area

**Outlet profile (`users/{uid}`)**
- The owner (or a staff manager) can update ordinary fields. `billingKeys()` lists every plan, subscription, payment and account-state field (`plan`, `subscription_*`, `razorpay_*`, `last_paid_at`, `paid_*`, `trial_*`, `account_status`, `is_frozen`, and more). **No browser can write them**, only the server and super admins. A new server-written billing field must be added to that list.
- A staff session cannot change `role_permissions`, `discount_limit`, `void_approval`, `alert_settings`, `upi_id` or `gstin`.

**Orders and the till**
- `orders`: only the owner's own session creates one directly; staff bills are saved by `app/api/pos/order`, and guest table or online orders by the server. **There is no unauthenticated create.** A staff session may update only `status`, `payment_method`, `payment_status` and `paid_at`, and may not delete. `owner_id` can never change.
- `cash_drawer`: a staff session may only add the automatic cash-sale entry; manual entries go through the server.
- `shifts`, `voids`, `returns`: cannot be edited or deleted. **`returns` can be created only by the server** (`app/api/returns`). Shifts above zero difference need a manager approval.
- `opening_balances`, `loyalty`, `activity_days`: an update must be by the owner of the existing record, and `owner_id` cannot change (the ids are guessable, so this stops one outlet taking over another's record).

**Staff**
- `staff`: staff sessions can read the roster (name, role, phone, active). **Nobody writes it from a browser**; `app/api/staff/manage` (owner session only) creates, edits, pauses and removes staff.
- `staff_links`: the owner's own session reads each person's login link. Never written from a browser.
- `staff_pins`: PIN hashes. **No rule on purpose: no browser can read or write them.**

**Public data**
- `public_outlets`: anyone can read one by id; the owner or a manager writes it, but only the owner's own session may change `upi_id` or `gstin`.
- `menu_items`, `menu_categories`: signed-in owner and staff only; the guest pages use `app/api/public-menu`.
- `receipts`: anyone with the link can read **one** receipt by id; nobody can list them. New receipts must use a random 32-character hex id (the old short ids were order numbers and could be counted through; old ones stay readable so sent links keep working).
- `table_sessions`: **readable only by the outlet.** A guest's screen gets their own session from `app/api/table/check-lock` (polled every few seconds), which checks their token. Created and changed by the server (guests) or the outlet (staff). The session token is stored only as a hash.

**Owner-only outlet data**
- `due_payments`: customer payments (khata), written only by `app/api/dues/settle`, readable by the outlet, never edited.
- Customers, expenses, stock logs, batches, products, suppliers, purchases, coupons, campaigns, floor tables, kitchen tickets and the rest: the outlet and super admins can read; the outlet writes, with manager-only changes where noted in the file. Raw materials, products, batches, coupons and menu items let any staff change only the quantity, stock or use-count field, so a sale can deduct stock; a dish's price and availability need a manager.
- `counters`: the invoice counter, readable and writable only by the outlet (the owner uid is the start of the document id).

**Server-only collections** (no browser write): `audit_logs`, `theft_alerts` (owners may mark read), `discount_approvals`, `shift_approvals`, `shift_sessions`, `stock_state`, `staff_meals`, `billing_payments`, `billing_ledger`, `pin_lockouts`, `rate_limits`, `staff_pins`, `staff_links` (read by the owner only).

**Group reads**
- Orders, cash drawer, returns, voids, shifts: a linked group owner can read them for branch reporting. Nothing else.

**Super admin**
- `admin_audit`: created and read by super admins only, never edited.
- `system/*`: any signed-in user can read; only super admins write.

**Default**
- Anything not listed is denied.

## Known gaps

- Older receipts keep their short ids and stay readable. Run `scripts/privacy-cleanup.mjs` to strip phone numbers from them.
- A staff session's Firestore access lasts up to an hour after the person is paused (a limit of Firebase tokens). Server routes check the staff record on every call, so money actions stop at once.
- A staff manager can still change menu prices directly; the audit record for price changes is written by a separate call.

## Server-side checks

| Route | Check |
|---|---|
| `staff-login` | Rate limit per IP and per link; PIN checked with a three-strike lockout per person; the person and the outlet must be active |
| `staff/manage` | Owner's own Google session only; every staff id must belong to that owner; pause, remove and role change revoke the person's sessions |
| `staff/verify-pin` | The owner's device lock screen; PIN checked on the server with its own lockout |
| `pos/order` | Re-adds the items with the outlet's GST rate and refuses a total, discount, charge or tip that does not match; staff must bill at menu prices; never overwrites a saved bill; refuses new bills when the plan has ended. In the same transaction: loyalty points (worked out by the server, never below zero, not spendable twice), coupon use, and the credit limit for cashiers. Items typed in at the till are audited |
| `returns` | Role permission; refund amount from what was paid; per-item and total caps; staff refund the way the bill was paid; one transaction; audit record |
| `theft/*` | Outlet and staff still active; PIN lockouts; approvals tied to one bill and amount; a void reverses cash, credit, points, coupon, stock and table total |
| `online-order`, `table/*` | Rate limits; outlet open for orders; prices from the outlet's menu; stock checked and taken in the same transaction; table token checked; table must exist and add-items closes once the bill is requested |
| `extract-menu` | Owner or manager of an active outlet with a live plan; 10 reads an hour and 30 a day per outlet; photo size and type limits; at most 6 AI calls per request |
| `dues/settle` | Owner, manager or cashier; one transaction lowers the balance, writes the payment record and adds cash to the drawer; cannot be overpaid |
| `revoke-sessions` | Valid owner ID token; staff tokens refused; rate limit per IP |

## How to change the rules

1. Edit `firestore.rules`.
2. Run `npm run test:rules` (and add a case for what you changed), then `npm test` and `npm run build`.
3. Deploy the app, **then** publish the rules: `firebase deploy --only firestore:rules` (or paste the file in the console). Rules do not deploy with the app.
4. If a rule closes a path an older client used (for example `staff` or `returns` writes), deploy the app first, or users on the old page will see failures.
