# 27. Staff, Roles and Login Links

## What it does

The owner adds staff and gives each one a role and a 4-digit PIN. Each staff member has a personal login link. Opening the link and entering the PIN signs them in to the outlet with only the pages their role allows. Every bill records who took it.

## Where it lives

- Roles and page permissions: [lib/staff.ts](../lib/staff.ts) (`ROLE_PAGES`, `canOpen`, `hashPin`)
- Staff management page: [app/staff-access/page.tsx](../app/staff-access/page.tsx)
- Personal login page: [app/staff/[code]/page.tsx](../app/staff/%5Bcode%5D/page.tsx)
- Login check on the server: [app/api/staff-login/route.ts](../app/api/staff-login/route.ts)
- Admin SDK helper: [lib/firebaseAdmin.ts](../lib/firebaseAdmin.ts)
- PIN lock on a shared device: `components/staff/StaffLock.tsx`
- Role enforcement in the layout: [components/layout/AppShell.tsx](../components/layout/AppShell.tsx)

## Roles

| Role | Can open |
|---|---|
| Owner | Everything |
| Manager | Everything except the super admin panel (includes Staff Access and Settings) |
| Cashier | Dashboard, floor, returns, POS, ongoing orders, order history, cash drawer, Z-report, khata, receipts |
| Waiter | Floor, POS, ongoing orders, table QR, table management |
| Kitchen | Kitchen display only |

## How a staff login works

1. The owner adds a person on Staff Access with a name, role and PIN. A login code is generated.
2. The owner copies the person's link (`/staff/<code>`) and sends it to them.
3. The staff member opens the link, enters the PIN on the keypad.
4. The server checks the code is valid and active, and that the PIN matches the stored hash.
5. The server issues a Firebase custom token that carries the outlet id, role, staff id and name.
6. The app signs in with that token. Data is scoped to the outlet, and the role limits the pages.

## Shared device PIN

If the owner has staff and signs in on a shared counter device, the POS asks who is working and checks the PIN locally. This identifies the person but is not a security boundary.

## How to use

- **Add someone:** Staff Access → fill in name, role and a 4-digit PIN → Add person.
- **Give access:** press Copy link and send it. Use New link to replace a link that may have leaked; the old one stops working.
- **Pause someone:** use the pause control. Their link stops working until reactivated.
- **Remove someone:** use the bin control. Their past bills keep their name.

## Setup needed

- `FIREBASE_SERVICE_ACCOUNT_JSON` must be set in the server environment (Vercel project settings). Without it, staff login shows a message that the owner must add the key.

## Limits

- The PIN identifies a person; it does not stop someone who holds the signed-in device.
- The login endpoint is rate-limited: 30 tries per IP and 10 per login link in 15 minutes. Repeated wrong PINs get a 429 (see [49](49_RATE_LIMITS_AND_CONCURRENCY.md)).
- Staff accounts are not yet tested end to end on the live database.
