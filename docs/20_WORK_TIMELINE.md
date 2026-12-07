# 20. Work Timeline (start to finish)

This is the order in which the system was built, from the first audit to the current release. Each entry names the feature document that explains it in detail.

## Stage 1 — Audit and security (first session)

- Audited the whole workspace: architecture, printer, authentication and security. See [19 Change Log](19_CHANGE_LOG.md).
- Replaced the two parallel sign-in systems and the fake email login with Google sign-in through Firebase Auth. See [18 Auth and Multi-Tenancy](18_MULTITENANT_AUTH_AND_SECURITY.md).
- Rewrote the database rules so every outlet's data is scoped to its owner. See [21 Security and Firestore Rules](21_SECURITY_AND_RULES.md).
- Replaced the client-side PIN on the admin page with a Firestore-stored super-admin flag. See [22 Super Admin Panel](22_SUPER_ADMIN_PANEL_UPGRADE.md).

## Stage 2 — Printing and receipts

- Surfaced hardware print failures to the cashier, fixed the 72mm width, and made the printed bill match the screen. See [23 Printing and Receipts](23_PRINTING_AND_RECEIPTS.md).

## Stage 3 — Multi-tenancy and cloud sync

- Scoped the table QR ordering flow to each outlet and synced the outlet's menu and orders to the cloud. See [13 Table QR](13_TABLE_QR.md) and [24 Data Model](24_DATA_MODEL.md).
- Removed dead code: the unused database library and an exposed AI key path.

## Stage 4 — Menu photo import

- Fixed the menu photo upload, which was failing because the Gemini key was rejected and the Groq models had been retired. See [25 Menu Photo Import](25_MENU_PHOTO_IMPORT.md).

## Stage 5 — Marketing site

- Rebuilt the public site in the HFC brand, with home, features, printing, pricing, about and contact pages. Removed unverified claims. See [16 Landing Page](16_LANDING_PAGE_AND_DESIGN_SYSTEM.md) and [26 Public Pages](26_PUBLIC_PAGES_AND_LOGIN.md).

## Stage 6 — Login and conversion

- Added a back link, page titles, a spinner, a trust line, a FAQ and a WhatsApp button. See [26 Public Pages and Login](26_PUBLIC_PAGES_AND_LOGIN.md).

## Stage 7 — Phase 1: restaurant essentials

1. Staff logins with PIN and roles. See [27 Staff, Roles and Login Links](27_STAFF_ROLES_AND_LOGIN.md).
2. Personal login links for each staff member. See [27 Staff, Roles and Login Links](27_STAFF_ROLES_AND_LOGIN.md).
3. GST invoices with CGST and SGST. See [28 GST Invoices](28_GST_INVOICES.md).
4. Split bills across payment methods. See [29 Split Bills](29_SPLIT_BILLS.md).
5. Working coupons. See [30 Coupons](30_COUPONS.md).
6. Floor plan and waiter view. See [31 Floor Plan and Waiter View](31_FLOOR_PLAN_AND_WAITER.md).
7. Kitchen display screen. See [32 Kitchen Display](32_KITCHEN_DISPLAY.md).

Along the way: a Z-report with exception alerts, shift history and a void log. See [33 Z-Report, Shifts and Voids](33_Z_REPORT_SHIFTS_VOIDS.md).

## Stage 8 — Phase 2: retail

1. Barcode products and scanning. See [34 Retail Products and Barcodes](34_RETAIL_PRODUCTS.md).
2. Purchases and suppliers. See [35 Purchases and Suppliers](35_PURCHASES_SUPPLIERS.md).
3. Returns and refunds. See [36 Returns and Refunds](36_RETURNS_REFUNDS.md).
4. Expiry tracking. See [37 Expiry Tracking](37_EXPIRY_TRACKING.md).

## Stage 9 — Phase 3: growth

1. Online ordering link. See [38 Online Ordering](38_ONLINE_ORDERING.md).
2. Zomato and Swiggy order entry. See [39 Zomato and Swiggy Orders](39_AGGREGATOR_ORDERS.md).
3. Loyalty points. See [40 Loyalty Points](40_LOYALTY_POINTS.md).
4. WhatsApp campaigns. See [41 WhatsApp Campaigns](41_WHATSAPP_CAMPAIGNS.md).
5. Multiple branches. See [42 Multiple Branches](42_MULTI_BRANCH.md).

## Current state

All three phases are built and deployed. What's still outstanding is listed in [43 Open Items and Rework](43_OPEN_ITEMS.md).


## Stage 10: Hardening and settings

1. Server-side pricing for guest orders, rate limits on public endpoints, transactions for shared numbers. See [49](49_RATE_LIMITS_AND_CONCURRENCY.md).
2. Platform upgrade to Next.js 15 and React 19.
3. Kitchen stations, per-outlet UPI payment QR, pilot branding removed.
4. Settings split into Restaurant Profile and System Settings; business preferences; backup; sign-out-everywhere. See [15](15_SETTINGS.md).
5. Documentation rewritten to match the code; automated tests added. See [48](48_AUTOMATED_TESTS.md).

Open items: [43 Open Items](43_OPEN_ITEMS.md).


Next.js 16 followed the Stage 10 work; see [19 Change Log](19_CHANGE_LOG.md) section 9.
