# 28. GST and Invoices

## What it does

Each bill carries a sequential invoice number, a GST amount split equally into CGST and SGST, and the outlet's GSTIN. The rate is set once for the whole outlet.

## Where it lives

- Calculation and numbering: `placeCurrentOrder` and `allocateInvoiceSeq` in [lib/store.tsx](../lib/store.tsx)
- Rate: System Settings → Tax and printer (saved to `users/{uid}.gst_default_rate`)
- GSTIN: Restaurant Profile (saved to `users/{uid}.gstin`)
- GSTIN on the bill: System Settings → Business Preferences → Show GSTIN on the bill
- On-screen bill: `components/pos/ReceiptModal.tsx`
- Printed bill: [lib/escpos.ts](../lib/escpos.ts)
- Counter rule: `counters` in [firestore.rules](../firestore.rules)

## How the numbers are worked out

1. Subtotal is the sum of item price × quantity.
2. Tax = subtotal × outlet rate, rounded to two decimals. The rate is `gst_default_rate` on the outlet profile (default 0).
3. CGST = half the tax, rounded. SGST = the rest, so the two always add up to the tax.
4. Total = subtotal + tax − discount + service charge + extra charges + tips.
5. Invoice number = `{prefix}-{sequence}`. The prefix comes from the outlet's invoice prefix setting (default `INV`).
6. The sequence comes from a shared counter for the outlet, read and written in one transaction. Two devices billing at the same moment get different numbers.

## What appears on a bill

- On screen: GSTIN (if shown), invoice number, CGST and SGST rows.
- Printed: GSTIN line (if shown), CGST and SGST rows with their rates, invoice number.

## How to use

1. Restaurant Profile → GSTIN: enter the outlet's GSTIN and save.
2. System Settings → Tax and printer → Default GST rate: choose the rate (for example 5%).
3. System Settings → Business Preferences → Show GSTIN on the bill: on or off.
4. Save. New bills use the rate immediately.

## Limits

- One rate for the whole outlet. Per-item rates and HSN codes are not supported yet (see [43](43_OPEN_ITEMS.md)).
- Prices are treated as exclusive of GST, so tax is added on top of the menu price. Many restaurants show prices inclusive of GST; confirm the treatment with the accountant. This is an open decision.
- Interstate supply (IGST) is not handled.
- If the counter cannot be reached within five seconds, for example offline, the bill uses the device's count. Numbers from two offline devices can then repeat. See [49](49_RATE_LIMITS_AND_CONCURRENCY.md).
