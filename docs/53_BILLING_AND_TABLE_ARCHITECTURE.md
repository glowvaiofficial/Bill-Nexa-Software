# Architecture

## Stack

- **App:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS. Hosted on Vercel.
- **Data:** Firebase Firestore (live listeners in the workspace), Firebase Authentication (Google sign-in for owners, custom tokens for staff and guests' sessions).
- **Server:** Next.js route handlers (`app/api/**`) using the Firebase Admin SDK. Only the server holds credentials.
- **Payments:** Razorpay payment links (prepaid months), with signed webhooks and a scheduled sync.
- **Scheduling:** GitHub Actions (every five minutes) and Vercel cron (daily).

## Areas of the app

| Area | Location | Who uses it |
|---|---|---|
| Public marketing site | `app/page.tsx`, `features`, `pricing`, `printing`, `about`, `contact` | Anyone |
| Sign-in and registration | `app/login`, `register`, `forgot-password` | Anyone |
| Owner workspace | `app/dashboard`, `place-order`, `floor`, `kitchen`, `menu-dashboard`, ... | Owners, managers, staff by role |
| Customer ordering | `app/order/[outletId]`, `app/table/[tableNumber]` | Guests with no account |
| Billing plan | `app/billing`, `components/billing` | Owners |
| Admin panel | `app/admin2006` | Super admins only |
| Server APIs | `app/api/**` | Browsers (with credentials), the webhook, schedulers |

## Data (Firestore collections)

Owner data is scoped by `owner_id` (the outlet's owner uid). Staff sessions carry the outlet id in their token.

| Collection | Purpose | Read | Write |
|---|---|---|---|
| `users` | Owner profile, outlet details, billing fields | Owner, super admin | Owner (not billing fields), server |
| `public_outlets` | Name, phone, address shown to guests | Anyone by id | Owner |
| `menu_items`, `menu_categories` | Menu | Owner and staff | Owner and manager |
| `orders`, `kitchen_tickets`, `cash_drawer`, `customers`, ... | Trading data | Owner and staff | Owner and staff |
| `table_sessions` | Table state for the floor | Anyone by id; outlet lists its own | Outlet |
| `receipts` | Bill links shown to customers | Anyone by id; outlet lists its own | Outlet |
| `billing_payments` | Payment attempts | Owner (own), super admin | Server |
| `billing_ledger` | Paid invoices and subscription events | Owner (own), super admin | Server |
| `admin_audit` | Admin actions | Super admin | Super admin (append only) |
| `system` | Scheduled-sync status, rate limits, admin session timeout | Signed-in users | Super admin |
| `rate_limits`, `razorpay_events`, `billing_config` | Server bookkeeping | Nobody from the browser | Server |

Anything not listed is denied by default.

## Realtime

- The workspace uses Firestore listeners (`onSnapshot`) for live data: the owner's profile, floor and table state, orders, kitchen tickets, and payment attempts.
- Some screens load a snapshot once (`getDocs`), such as reports and menu lookups. Those refresh when the page is opened again.

## Guests and tokens

A guest opening a table receives a random token from the server. The server stores only a hash of it on the table session, and checks the token on every guest action (add items, request bill, check lock). The guest's browser keeps the token in session storage.

## Access rules in the app

- **Owner setup:** outlet details are required before the workspace opens.
- **Trial and plan:** `lib/billingAccess.ts` decides the state (trial, active, grace, locked). A locked outlet sees the pop-up, and customers can't place new orders with it (`lib/outletAccess.ts`).
- **Staff:** each role sees only the pages it's allowed (`lib/staff.ts`).
