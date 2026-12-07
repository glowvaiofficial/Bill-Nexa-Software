# 35. Purchases and Suppliers

## What it does

Records suppliers and the stock the outlet buys from them. Receiving a purchase adds the quantities to stock, sets each product's cost, and creates a batch with an expiry date.

## Where it lives

- Page: [app/purchases/page.tsx](../app/purchases/page.tsx)
- Data: `suppliers`, `purchases`, and `batches` (see [24 Data Model](24_DATA_MODEL.md))
- Access: owner and manager only

## How receiving works

1. Add the supplier (name, phone, optional GSTIN).
2. Choose the supplier, enter the invoice number and date.
3. Add each product with the quantity, unit cost and expiry date.
4. Enter the amount paid now (optional; the rest shows as due).
5. Receive into stock. This:
   - saves the purchase
   - creates one batch per line
   - adds the quantity to each product's stock
   - sets each product's cost to the latest unit cost

## How to use

Catalog & Inventory → Purchases & Suppliers. The history at the bottom lists every purchase with total and amount due.

## Limits

- No purchase editing or cancellation after saving.
- Amounts due are not yet linked to a supplier payment page.
- Stock and cost updates are made from the browser; if the connection drops partway, a purchase can be saved without every product updated.
