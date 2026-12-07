# 33. Z-Report, Shifts and Voids

## What it does

- **Z-report:** a one-page summary of a day's sales, payments, expected cash, top items, refunds, voids and exceptions.
- **Shift history:** each cash-drawer close is saved to the cloud.
- **Void log:** every deleted bill is recorded before removal.
- **Alerts:** large discounts, large credit bills, voids and cash short or over.

## Where it lives

- Z-report page: [app/z-report/page.tsx](../app/z-report/page.tsx)
- Shift close: `closeShift` in [lib/store.tsx](../lib/store.tsx), writes `shifts`
- Void log: `deleteOrder` in [lib/store.tsx](../lib/store.tsx), writes `voids`
- Cash drawer close: [app/cash-drawer/page.tsx](../app/cash-drawer/page.tsx)

## How the Z-report is calculated

- Bills counted: all orders for the chosen date that are not deleted.
- Gross and discounts, tips and extras, GST.
- Payments by method, using each split part when a bill was split.
- Expected cash = opening float + manual cash in − manual cash out.
- Refunds and net sales, from the returns for the date.
- Alerts:
  - a discount over 20% of the bill's items
  - a credit bill of ₹2,000 or more
  - any voided bill that day
  - a shift closed with a difference

## How to use

1. Reports → Z-Report. Choose the date (today by default).
2. Read the summary and alerts.
3. Print the page, or Share summary to send the figures on WhatsApp.

## Limits

- Expected cash only counts manual cash entries and the opening float. Sales-paid cash is recorded in the drawer automatically.
- The void log is written from the browser; a deleted bill with no connection is not logged.
