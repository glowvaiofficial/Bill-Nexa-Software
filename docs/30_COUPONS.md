# 30. Coupons

## What it does

The owner creates discount codes. A cashier types a code at the cart. The code is checked against the bill, applied, and counted on the coupon.

## Where it lives

- Coupon checks: [lib/coupons.ts](../lib/coupons.ts) (`evaluateCoupon`)
- Management page: [app/marketing/page.tsx](../app/marketing/page.tsx) (Grow Your Business → Offers & Coupons)
- Applying at the cart: `components/pos/CartOverlay.tsx`
- Counting the use: `placeCurrentOrder` in [lib/store.tsx](../lib/store.tsx), an atomic increment
- Data: `coupons` collection (see [24 Data Model](24_DATA_MODEL.md))
- Tests: `tests/coupons.test.ts` (see [48](48_AUTOMATED_TESTS.md))

## Coupon rules

- **Type:** percent off, or a flat rupee amount. A flat amount never exceeds the bill.
- **Minimum bill:** optional. The coupon is refused below it.
- **Valid until:** optional date. The coupon is refused after it.
- **Max uses:** optional. The coupon is refused once used up.
- **Active:** a coupon can be paused and resumed.
- A valid coupon replaces the manual special discount on that bill.

## How to use

**Create:** Offers & Coupons → enter the code (3 to 16 letters or numbers), type and value, optional minimum, expiry and maximum uses → Create coupon. Only owners and managers can create coupons.

**Apply:** at the cart, type the code and press Apply. The result shows under the box. Remove clears it.

**Pause or delete:** use the controls in the coupon list.

## Limits

- The coupon list is read on each device. A brand-new coupon can take a moment to appear on another device.
- A coupon cannot be combined with the manual discount on the same bill.
- The use count is incremented atomically, so the count is always right. The maximum-uses check runs against the device's copy of the coupon, so two tills racing for the last use can both pass. See [49](49_RATE_LIMITS_AND_CONCURRENCY.md).
