# 37. Expiry Tracking

## What it does

Each delivery of retail stock keeps its own expiry date. Sales use up the batch that expires soonest first. The Expiry page shows what has expired or is about to, and lets a manager write off spoiled stock.

## Where it lives

- Page: [app/expiry/page.tsx](../app/expiry/page.tsx)
- Batch creation: [app/purchases/page.tsx](../app/purchases/page.tsx) and [app/returns/page.tsx](../app/returns/page.tsx)
- First-expiry-first-out on sale: `placeCurrentOrder` in [lib/store.tsx](../lib/store.tsx)
- Data: `batches` (see [24 Data Model](24_DATA_MODEL.md))

## Bands

| Band | Meaning |
|---|---|
| Expired | Expiry date is before today |
| Expiring within 7 days | Due in 0–7 days |
| Expiring within 30 days | Due in 8–30 days |
| Good for now | More than 30 days |
| No expiry recorded | Batch has no date (for example, returned stock) |

Each band shows its value at cost.

## How to use

- **Record expiry:** on a purchase, fill in the expiry date for each product line.
- **Check:** Catalog & Inventory → Expiry Tracking.
- **Write off:** in the Expired band, press Write off. The batch goes to zero and product stock drops by the same quantity.

## Limits

- Batches are depleted in the browser on each sale. Two devices selling the same batch at the same moment can both use it.
- Returned items have no expiry date, so they are sold after dated stock.
- Batches are created only for products received through purchases.
