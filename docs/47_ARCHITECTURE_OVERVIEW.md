# 47. Architecture Overview

## Shape of the system

- **Front end:** Next.js 16 App Router with React 19. Every outlet screen is a client page.
- **State:** one React context, [lib/store.tsx](../lib/store.tsx), holds the outlet's data and actions. It subscribes to Firestore with live listeners, filtered by the outlet id.
- **Database:** Cloud Firestore. [firestore.rules](../firestore.rules) is the security boundary.
- **Identity:** Firebase Auth. Owners use Google. Staff use a custom token issued by [app/api/staff-login](../app/api/staff-login/route.ts).
- **Server routes:** guest ordering and pricing, staff login, rate limits, sign-out-everywhere, menu photo import. Everything else runs in the browser.
- **Hosting:** Vercel, project `hfc-billing-software`.

## Main flows

1. **Sign-in:** Google, or a staff link and PIN → `onAuthStateChanged` → the outlet id comes from the token (staff) or the uid (owner) → profile and data load.
2. **Selling:** POS → cart → place order → transaction for the invoice number → order document, kitchen ticket, batch and ingredient deduction in transactions, cash entry, loyalty update, coupon count → print.
3. **Guest ordering:** table QR or online page → server route prices the order from the menu → session or order document → kitchen ticket → the owner sees it live.
4. **Money:** shifts, voids, returns and the Z-report read the same order and cash data.
5. **Settings:** owner changes profile, billing rules, ordering switches and UPI ID; the POS, receipts and public pages read them.
6. **Admin:** the super admin changes plans, freezes outlets and publishes broadcasts; every action is logged.

## Key design choices

- **One outlet id everywhere:** every outlet document carries `owner_id`, so rules and queries use the same field.
- **Calculation in the browser for the POS:** totals, tax, discounts and service charge are calculated on the device for responsiveness. Guest orders are priced on the server.
- **Transactions for shared numbers:** invoice numbers, batch stock and ingredient stock.
- **Atomic increments** for product stock, loyalty points and coupon uses.
- **Public surfaces are narrow:** menu, outlet details, sessions, receipts and guest orders. Everything else needs sign-in.
- **Settings in the cloud:** anything an outlet configures lives in its own documents, not in the browser, so it follows the owner across devices.

## Where things are

- Pages: `app/`
- Shared UI: `components/`
- Logic and helpers: `lib/`
- Types: `types/index.ts`
- Rules: `firestore.rules`
- Server routes: `app/api/`
- Unit tests: `tests/`
- Documentation: `docs/`

See [01](01_SYSTEM_ARCHITECTURE.md) for the stack and [24](24_DATA_MODEL.md) for every collection.
