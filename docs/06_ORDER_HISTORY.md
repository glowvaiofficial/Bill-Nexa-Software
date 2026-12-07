# 06. Order History

## Where it lives

- Page: [app/order-history/page.tsx](../app/order-history/page.tsx)
- Bill view and reprint: [components/pos/ReceiptModal.tsx](../components/pos/ReceiptModal.tsx)

## Purpose

Order History is the outlet's record of past bills. Use it to find a bill, check what was paid and how, and print it again.

## What you can do

- **Search** by order number, customer name or phone.
- **View bill** to open the receipt: items, discount, service charge, tips, GST and payment lines.
- **Reprint Bill** to a paired printer, or to the browser dialog if no printer is connected (see [23](23_PRINTING_AND_RECEIPTS.md)).

## What is kept

- Bills stay in the history after the day closes.
- Deleting a bill records it in the Z-report's voids list (see [33](33_Z_REPORT_SHIFTS_VOIDS.md)).

## Limits

- Date filters use the device's date (see [43](43_OPEN_ITEMS.md)).
- A long history loads in full on the device; narrow the search to keep the list short.
- Refunds are recorded in Returns, not on the original bill. See [36](36_RETURNS_REFUNDS.md).
- Filtering by payment method is not available yet.
