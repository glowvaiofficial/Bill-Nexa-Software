# 36. Returns and Refunds

## What it does

A cashier finds a past bill, chooses the items and quantities returning, records a reason and the refund method. Stock and cash are updated.

## Where it lives

- Page: [app/returns/page.tsx](../app/returns/page.tsx)
- Data: `returns` (plus stock, batch and cash entries it creates)
- Reports: the Z-report shows refunds and net sales ([33 Z-Report](33_Z_REPORT_SHIFTS_VOIDS.md))

## Rules

- A bill cannot be returned for more than was bought. Earlier returns for the same bill are counted.
- Each return needs a reason.
- Returns cannot be edited or deleted afterwards.

## What a return does

- Records the return with its lines, total, refund method, reason and who took it.
- Retail items go back into product stock.
- Retail items also go back as an undated batch.
- A cash refund creates a cash-drawer "out" entry labelled Refund.

## How to use

1. Operations → Returns & Refunds.
2. Type the bill number and pick the bill.
3. Enter the quantity to return for each item.
4. Choose the refund method (cash, UPI, card, or reduce khata dues).
5. Enter the reason and press Record return.

## Limits

- A returned item loses its original expiry date.
- Refunds to UPI or card are only recorded, not sent; the money moves outside the app.
- Returns of menu (non-retail) items do not change stock.
