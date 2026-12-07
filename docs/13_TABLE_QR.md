# 13. Table QR and Dine-In Ordering

## Where it lives

- Owner QR setup: [app/table-qr/page.tsx](../app/table-qr/page.tsx)
- Owner table view: [app/admin/tables/page.tsx](../app/admin/tables/page.tsx), [app/admin/tables/[tableNumber]/page.tsx](../app/admin/tables/%5BtableNumber%5D/page.tsx)
- Guest flow: [app/table/[tableNumber]/page.tsx](../app/table/%5BtableNumber%5D/page.tsx), [app/table/[tableNumber]/track/page.tsx](../app/table/%5BtableNumber%5D/track/page.tsx), `components/table/*`
- Server routes: [app/api/table](../app/api/table/) (`create-session`, `check-lock`, `add-items`, `request-bill`, `release-table`)

## Purpose

A guest scans a code on the table, sees the outlet's menu, orders from their phone, and asks for the bill. No sign-in is needed. The order goes to the kitchen and into the outlet's bill for that table.

## Setup (owner)

1. In System Settings, make sure **Table QR ordering** is on (see [15](15_SETTINGS.md)).
2. Set a **UPI ID** in System Settings if guests should pay from their phones (see [15](15_SETTINGS.md)).
3. On the Table QR page, print one card per table. Each code points to this outlet's own menu.
4. Reprint a code if the outlet's details change.

**Older codes:** a code printed before outlets had their own links opens a shared fallback. Reprint those codes.

## The guest flow

1. **Scan** the table code. The welcome screen shows the outlet's name.
2. **Order:** browse the menu, add dishes, and send a round. The round is priced from the outlet's menu on the server; the browser's prices are ignored. Dishes that are off or missing are refused with a message.
3. **Track:** the bill tracker shows the table's rounds and running total.
4. **Request bill:** the table is marked for payment and the bill appears for the cashier. If the outlet has a UPI ID, the screen shows a scan-to-pay code for it. With no UPI ID, no payment code is shown and the guest pays at the counter.

Payment by UPI from the guest's phone is confirmed by the cashier, who then releases the table. Nothing marks the bill paid automatically.

## Owner side

- Each round creates a kitchen ticket with its station on each line (see [32](32_KITCHEN_DISPLAY.md)).
- The table's session shows on the floor and table views with its rounds.
- **Release table** ends the session once the guests have paid and left.

## When ordering is paused

With **Table QR ordering** off, a guest who scans a code cannot open a new table. The message asks them to call for staff. Existing tables keep working.

## Limits

- Table sessions and receipts are readable and writable without sign-in, by design. Each session has a token only the guest's browser holds. See [21](21_SECURITY_AND_RULES.md).
- The guest menu falls back to a small built-in sample if the outlet's menu cannot be read. Check the menu on a phone after setup.
