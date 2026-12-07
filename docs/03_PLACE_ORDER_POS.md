# 03. Place Order (POS)

## Where it lives

- Page: [app/place-order/page.tsx](../app/place-order/page.tsx)
- Cart and payment: [components/pos/CartOverlay.tsx](../components/pos/CartOverlay.tsx)
- Portion picker: [components/pos/PortionModal.tsx](../components/pos/PortionModal.tsx)
- Receipt and print: [components/pos/ReceiptModal.tsx](../components/pos/ReceiptModal.tsx)
- Kitchen ticket: [components/pos/KOTModal.tsx](../components/pos/KOTModal.tsx)
- Digital receipt page: [app/receipt/page.tsx](../app/receipt/page.tsx)
- Logic: `placeCurrentOrder` in [lib/store.tsx](../lib/store.tsx)

## Purpose

The POS is the billing screen. A cashier builds a cart from the outlet's menu or retail products, applies discounts and charges, takes payment, and prints or shares the bill. Each completed bill writes an order, a kitchen ticket, a cash entry where cash was taken, stock and batch changes, loyalty points and coupon use, all in one step.

## Building the cart

- Tap a dish to add one portion. Dishes with a half and full price offer `1 Person` and `2 Persons`; the portion picker opens for the choice.
- Scan a barcode to add a retail product (see [34](34_RETAIL_PRODUCTS.md)).
- Change quantity from the cart. Unavailable items are greyed out.
- A dish set to bar is still billed normally; it prints on the bar ticket (see [32](32_KITCHEN_DISPLAY.md)).

## Totals

Lines are added up, then in order:

1. **Discount:** a fixed amount or a percentage, or a coupon (see [30](30_COUPONS.md)), and loyalty points redeemed (see [40](40_LOYALTY_POINTS.md)).
2. **Service charge:** the outlet's percentage, shown as its own line. Set in System Settings.
3. **Extra charges:** a labelled amount such as packaging.
4. **Tips.**
5. **GST:** CGST and SGST as halves when the outlet's GST rate is above zero. The default is 0%. GST is added on top of menu prices.

**Cashier discount limit:** when the outlet has set a discount cap, cashiers and waiters cannot discount above it. The screen stops the value at the limit. Owners and managers are not limited. The cap is enforced in the POS screen only.

## Payment

- **Cash, UPI, card:** a single payment.
- **Split:** two or more methods, each with an amount that must add up to the total. The cash drawer records only the cash part (see [29](29_SPLIT_BILLS.md)).
- **Due (credit):** charged to a customer's khata (see [11](11_DUE_CUSTOMERS.md)). No cash drawer entry.
- Checkout is blocked while one is already in progress, so a double tap creates one bill.

## Bill numbers

- Each bill gets an invoice number from the outlet's counter: `PREFIX-00001`, with the prefix set in System Settings. Numbers are shared across devices; see [49](49_RATE_LIMITS_AND_CONCURRENCY.md) for what happens offline.
- The bill shows the outlet's name, address, phone, FSSAI, GSTIN (if the owner has chosen to show it), the items, totals, payment lines, the invoice number and the footer message.

## Printing and sharing

- **Print:** to a paired Bluetooth or USB thermal printer, or to the browser dialog if none is connected (see [23](23_PRINTING_AND_RECEIPTS.md)).
- **KOT:** a kitchen ticket, printed or sent to the kitchen display.
- **Digital bill:** a short link to `/receipt?id=…`. It shows the bill and, when the owner has set a UPI ID, a scan-to-pay QR for it. With no UPI ID, no payment block appears.
- **WhatsApp:** opens a message with the bill link and the amount.

## Limits

- Totals and discounts are calculated in the browser. The cap and the minimums are checked on the screen, not on the server.
- Retail stock and batch deduction run in transactions, but a sale still needs the connection to complete; offline sales are not queued (see [43](43_OPEN_ITEMS.md)).
- Printing is not yet proven on the outlet's own hardware; see [45](45_TEST_CHECKLIST.md).
