# 05. Ongoing Orders

## Where it lives

- Page: [app/ongoing-orders/page.tsx](../app/ongoing-orders/page.tsx)
- Kitchen ticket: [components/pos/KOTModal.tsx](../components/pos/KOTModal.tsx)

## Purpose

Ongoing Orders shows orders that are still open: dine-in tables, takeaway, delivery, guest QR rounds, online orders and platform orders. Front-of-house staff use it to see what is waiting and to mark orders served.

## What it shows

- Each open order with its number, type, table or customer, items and time since it was placed.
- Online and platform orders waiting to be accepted. The Notifications page flags them as urgent after the minutes set in Settings (see [15](15_SETTINGS.md)).
- Table rounds from guests, with the table they belong to (see [13](13_TABLE_QR.md)).

## Statuses

| Status | Meaning |
|---|---|
| `pending` | Placed, not yet being prepared |
| `cooking` | On the kitchen display, being prepared |
| `served` | Delivered to the table or customer |
| `completed` | Paid and closed |
| `cancelled` | Cancelled |

The kitchen display moves a ticket from new to cooking to ready. See [32](32_KITCHEN_DISPLAY.md).

## Actions

- **Mark served** on an order.
- **Cancel** an order.

Payment is taken from the POS (see [03](03_PLACE_ORDER_POS.md)), not from this page.

## Limits

- Orders from another device appear as soon as they are saved. A device with no connection shows the last list it had.
- Reprinting a kitchen ticket from this page is not available yet; reprint from the POS or the kitchen display.
