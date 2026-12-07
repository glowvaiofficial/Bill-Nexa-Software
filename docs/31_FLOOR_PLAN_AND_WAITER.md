# 31. Floor Plan and Waiter View

## What it does

The floor plan shows the outlet's tables by section, with live status. Tapping a table starts its dine-in order. Managers lay out the tables.

## Where it lives

- Page: [app/floor/page.tsx](../app/floor/page.tsx)
- Tables sync: the `floor_tables` listener in [lib/store.tsx](../lib/store.tsx)
- Live status: `table_sessions` written by the table QR flow (see [13 Table QR](13_TABLE_QR.md))
- Roles: cashier and waiter can open `/floor` ([lib/staff.ts](../lib/staff.ts))

## Status colours

| Status | Meaning |
|---|---|
| Free (green) | No active guest session |
| Ordering (blue) | Guests have an active session |
| Bill requested (amber) | Guests asked for the bill |

Each occupied table shows its running total.

## How to use

**Use it:** choose a section tab, tap a table. The POS opens for that table as a dine-in order.

**Lay it out (owner or manager):** the Add a table form takes a table number, section and seats. The list at the side removes a table.

Once any table is saved, the saved layout replaces the starter tables everywhere, including the QR page.

## Limits

- Tables have no drawn position; they are shown as tiles grouped by section.
- A table is shown as Ordering only from QR guest sessions. A dine-in order placed at the counter does not change the status here.
