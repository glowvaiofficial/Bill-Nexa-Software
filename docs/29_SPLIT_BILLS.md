# 29. Split Bills

## What it does

A single bill can be paid in two parts, for example part cash and part UPI. Each part is recorded, the cash drawer takes only the cash part, and the Z-report counts each method by its share.

## Where it lives

- Cart input and validation: `components/pos/CartOverlay.tsx`
- Storing the payments: `placeCurrentOrder` in [lib/store.tsx](../lib/store.tsx)
- Printed bill lines: [lib/escpos.ts](../lib/escpos.ts)
- Z-report counting: [app/z-report/page.tsx](../app/z-report/page.tsx)

## How it works

1. At checkout, choose split payment and pick two methods with amounts.
2. The two amounts must add up to the grand total, or the cart refuses.
3. The order stores `payments` as a list of `{method, amount}`.
4. The cash drawer receives one entry for the cash portion only.
5. The printed bill lists each payment line.

## How to use

Cart → Checkout → Split → choose method 1 and amount → method 2 fills the rest → Place order.

## Limits

- Two parts only. Three-way splits are not supported.
- A split with khata (due) credit is not handled; use a single method for credit bills.
