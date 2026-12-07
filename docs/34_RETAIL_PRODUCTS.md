# 34. Retail Products and Barcodes

## What it does

The outlet keeps a product catalogue for packaged goods. Products are added to the cart by scanning or typing a barcode. Each sale reduces stock.

## Where it lives

- Catalogue page: [app/products/page.tsx](../app/products/page.tsx)
- Scan box on the POS: [app/place-order/page.tsx](../app/place-order/page.tsx)
- Barcode lookup and stock reduction: `addProductByBarcode` and `placeCurrentOrder` in [lib/store.tsx](../lib/store.tsx)
- Data: `products` collection

## Product fields

Barcode (unique per outlet), name, category, selling price, optional cost, current stock, low-stock level, active flag.

## Behaviour

- Scanning a known barcode adds the product to the cart. An unknown barcode is reported.
- A paused product or one with no stock left cannot be added.
- Stock falls on each sale and is put back on a return.
- A product shows Low when its stock is at or below its low-stock level.

## How to use

**Add a product:** Catalog & Inventory → Retail Products → enter the barcode (scan or type), name, category, price, optional cost and opening stock → Add product.

**Sell it:** on the POS, click the scan box at the top, scan the barcode (most scanners press Enter automatically), and the product goes into the cart.

**Adjust stock:** use the + and − controls on the product line.

## Limits

- A scanner must be a keyboard-type scanner, which is the usual kind.
- Only owners and managers add or delete products; any staff can reduce stock through sales.
- Stock is one number per product; expiry is tracked separately (see [37 Expiry Tracking](37_EXPIRY_TRACKING.md)).
