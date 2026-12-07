# HFC Billing Software: Documentation Index

HFC Billing Software is a restaurant and retail point-of-sale (POS) and operations app. It runs in the browser on Next.js (App Router, React 19) with Cloud Firestore as the database, Firebase Auth for sign-in, and Vercel for hosting. One deployment serves many outlets; every outlet's data is kept apart by its owner id.

Each outlet's data, settings, and public pages are described in the per-feature documents below. Read them as they stand today. Anything still open is listed in [43 Open Items](43_OPEN_ITEMS.md).

## Start here

| Need | Read |
|---|---|
| How the system fits together | [01 System Architecture](01_SYSTEM_ARCHITECTURE.md), [47 Architecture Overview](47_ARCHITECTURE_OVERVIEW.md) |
| Setup, deploy, troubleshooting | [44 Runbook](44_RUNBOOK.md) |
| Verify a release | [45 Test Checklist](45_TEST_CHECKLIST.md), [48 Automated Tests](48_AUTOMATED_TESTS.md) |
| What is still to do | [43 Open Items](43_OPEN_ITEMS.md) |
| Who can do what | [46 Permissions Matrix](46_PERMISSIONS_MATRIX.md) |
| Security, rules, rate limits | [21 Security and Firestore Rules](21_SECURITY_AND_RULES.md), [49 Rate Limits and Concurrency](49_RATE_LIMITS_AND_CONCURRENCY.md) |

## Feature documents

| # | Document | Covers |
|---|---|---|
| 01 | [System Architecture](01_SYSTEM_ARCHITECTURE.md) | Stack, sync model, server routes |
| 02 | [Dashboard](02_DASHBOARD.md) | Sales and stock summary, auto-refresh |
| 03 | [Place Order (POS)](03_PLACE_ORDER_POS.md) | Billing, payments, discounts, service charge, receipts |
| 04 | [Menu Dashboard](04_MENU_DASHBOARD.md) | Menu cards, items, kitchen or bar station, photo import |
| 05 | [Ongoing Orders](05_ONGOING_ORDERS.md) | Open orders and their status |
| 06 | [Order History](06_ORDER_HISTORY.md) | Past bills, search, reprint |
| 07 | [Items and Dish Stock](07_ITEMS_STOCK.md) | Dish availability and portion stock |
| 08 | [Raw Materials](08_RAW_MATERIALS.md) | Ingredient stock and automatic deduction |
| 09 | [Cash Drawer](09_CASH_DRAWER.md) | Cash in and out, opening float |
| 10 | [Expenses](10_EXPENSES.md) | Running costs |
| 11 | [Due Customers (Khata)](11_DUE_CUSTOMERS.md) | Credit customers and settlements |
| 12 | [Employees](12_EMPLOYEES.md) | Employee records |
| 13 | [Table QR and Dine-In](13_TABLE_QR.md) | QR codes, guest ordering, bill requests |
| 14 | [Sales Reports](14_SALES_REPORTS.md) | Sales analysis and GSTR-1 export |
| 15 | [Settings](15_SETTINGS.md) | Restaurant Profile and System Settings |
| 16 | [Public Website and Design](16_LANDING_PAGE_AND_DESIGN_SYSTEM.md) | Marketing site, brand rules |
| 17 | [Super Admin Panel](17_SUPER_ADMIN_PANEL.md) | Platform administration |
| 18 | [Multi-Tenant Architecture and Auth](18_MULTITENANT_AUTH_AND_SECURITY.md) | Tenancy model, Google sign-in |
| 19 | [Change Log](19_CHANGE_LOG.md) | What changed, release by release |
| 20 | [Work Timeline](20_WORK_TIMELINE.md) | Stages from first build to now |
| 21 | [Security and Firestore Rules](21_SECURITY_AND_RULES.md) | Identities, rule helpers, rules by area |
| 22 | [Super Admin Upgrade](22_SUPER_ADMIN_PANEL_UPGRADE.md) | Plans, freezes, broadcasts, audit log |
| 23 | [Printing and Receipts](23_PRINTING_AND_RECEIPTS.md) | Thermal bills, KOTs, paper widths |
| 24 | [Data Model](24_DATA_MODEL.md) | Every collection and its fields |
| 25 | [Menu Photo Import](25_MENU_PHOTO_IMPORT.md) | Reading a menu card photo |
| 26 | [Public Pages and Login](26_PUBLIC_PAGES_AND_LOGIN.md) | Public routes, sign-in pages |
| 27 | [Staff, Roles and Login Links](27_STAFF_ROLES_AND_LOGIN.md) | Roles, PINs, personal links |
| 28 | [GST and Invoices](28_GST_INVOICES.md) | Tax, GSTIN, invoice numbers |
| 29 | [Split Bills](29_SPLIT_BILLS.md) | Two-part payments |
| 30 | [Coupons](30_COUPONS.md) | Discount codes |
| 31 | [Floor Plan and Waiter View](31_FLOOR_PLAN_AND_WAITER.md) | Tables and tap-to-order |
| 32 | [Kitchen Display](32_KITCHEN_DISPLAY.md) | Live tickets, stations |
| 33 | [Z-Report, Shifts and Voids](33_Z_REPORT_SHIFTS_VOIDS.md) | Day close, voids, alerts |
| 34 | [Retail Products and Barcodes](34_RETAIL_PRODUCTS.md) | Retail catalogue and scanning |
| 35 | [Purchases and Suppliers](35_PURCHASES_SUPPLIERS.md) | Receiving stock |
| 36 | [Returns and Refunds](36_RETURNS_REFUNDS.md) | Returns |
| 37 | [Expiry Tracking](37_EXPIRY_TRACKING.md) | Batches and expiry |
| 38 | [Online Ordering](38_ONLINE_ORDERING.md) | Public order page |
| 39 | [Zomato and Swiggy Orders](39_AGGREGATOR_ORDERS.md) | Platform order entry |
| 40 | [Loyalty Points](40_LOYALTY_POINTS.md) | Earning and redeeming |
| 41 | [WhatsApp Campaigns](41_WHATSAPP_CAMPAIGNS.md) | Campaign messages |
| 42 | [Multiple Branches](42_MULTI_BRANCH.md) | Branch links and group totals |
| 43 | [Open Items](43_OPEN_ITEMS.md) | Remaining work |
| 44 | [Runbook](44_RUNBOOK.md) | Setup, deploy, troubleshooting |
| 45 | [Test Checklist](45_TEST_CHECKLIST.md) | Live verification steps |
| 46 | [Permissions Matrix](46_PERMISSIONS_MATRIX.md) | Roles and access |
| 47 | [Architecture Overview](47_ARCHITECTURE_OVERVIEW.md) | Main flows and design choices |
| 48 | [Automated Tests](48_AUTOMATED_TESTS.md) | Unit tests and how to run them |
| 49 | [Rate Limits and Concurrency](49_RATE_LIMITS_AND_CONCURRENCY.md) | Public endpoints, shared counters |
| 50 | [Admin Panel Guide](50_ADMIN_PANEL_GUIDE.md) | Every admin tab, billing overrides, payments, security settings |
| 51 | [Security Audit](51_SECURITY_AUDIT.md) | Who can do what, protections in place, audit results, open items |
| 52 | [Operations Guide](52_OPERATIONS_GUIDE.md) | Environment variables, deploys, schedules, webhooks, sessions |
| 53 | [Billing and Table Architecture](53_BILLING_AND_TABLE_ARCHITECTURE.md) | Data, realtime, guest tokens, access rules |
| 54 | [Testing Guide](54_TESTING_GUIDE.md) | Automated and live checks, manual checks |
| 55 | [Audit and Fixes, December 2026](55_AUDIT_FIXES_2026-12.md) | What changed after the full code audit, deploy order, tests, what is still open |
| — | [Billing Setup](BILLING_SETUP.md) | Prepaid months, payment outcomes, Razorpay setup |
| — | [Customer Guide](CUSTOMER_GUIDE.md) | Owner-facing guide to the whole workspace |

## Quick start

```bash
npm install
npm run dev        # local development
npm test           # unit tests
npm run build      # must pass before deploying
```

Environment variables and Firebase console steps are in [44 Runbook](44_RUNBOOK.md).

## Conventions used in these documents

- "Owner" is the signed-in Google account that owns an outlet. "Staff" is a person signed in with a personal login link and PIN.
- Money is in rupees. GST is shown as CGST and SGST on the bill when a rate is set.
- Anything that is not yet verified on real hardware, or on the live database, is marked as such in the feature document.
