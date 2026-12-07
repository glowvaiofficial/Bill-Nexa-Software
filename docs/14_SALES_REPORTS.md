# 14. Sales Reports

## Where it lives

- Page: [app/sales-reports/page.tsx](../app/sales-reports/page.tsx)

## Purpose

Sales Reports turns the outlet's bills into figures over a date range: how much was sold, how it was paid, which dishes sell, and the GST return for the period.

## What it shows

- **Gross sales** for the range, excluding deleted bills and voids.
- **Discounts and tips** given and taken.
- **Payment split:** cash, UPI, card and due, each as a total.
- **Top dishes:** ranked by portions sold and revenue. Half and full portions are grouped under the same dish.
- **Trend chart** for the range.

## GST

- The GST rate is the outlet's default rate in System Settings (0% unless set).
- The export for the GST return uses the outlet's own GSTIN from its profile. If the GSTIN is blank, the export's GSTIN field is blank too; fill it in before filing.

## Export

- **GSTR-1 (B2C small):** one line per bill with the taxable value, CGST and SGST. Check the totals against the Z-report before filing.

## Limits

- Date ranges use the device's date (see [43](43_OPEN_ITEMS.md)).
- The export is a file for review. It is not sent to the GST portal.
- Totals include only bills saved on the cloud; a device working offline may be missing its last bills.
