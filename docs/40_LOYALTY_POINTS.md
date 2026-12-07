# 40. Loyalty Points

## What it does

Customers are identified by their 10-digit mobile number. They earn points on each paid bill and can use points to pay part of a later bill.

## Where it lives

- Management page: [app/loyalty/page.tsx](../app/loyalty/page.tsx) (Grow Your Business → Loyalty Points)
- Earning and redeeming at checkout: `placeCurrentOrder` in [lib/store.tsx](../lib/store.tsx), and the points box in `components/pos/CartOverlay.tsx`
- Settings: System Settings → Business Preferences → Loyalty and invoices (`loyalty_earn_per_100` and `loyalty_value_per_point` on the outlet profile)
- Data: `loyalty` (document id `{owner}_{phone}`)

## Earning

Points = floor(bill total × points per ₹100 ÷ 100). The default is one point per ₹100. Each paid bill with a valid mobile number also adds one visit and the bill total to lifetime spend.

## Redeeming

When a known customer is at the cart with points, a box shows their balance and what it is worth. Enter a number of points or press Use max. The most points that can be used is limited to the balance and to what is left of the bill. The discount reduces the bill, and the points are taken off the balance when the bill is saved.

## How to use

1. Loyalty Points → set points per ₹100 and the value of one point → Save settings.
2. Each bill with a customer's mobile number earns points automatically.
3. At the next bill, enter the customer's number at the cart; the points box appears.
4. Search members by name or number on the same page.

## Limits

- Points are earned on the amount the customer actually pays, so a bill paid with points earns on the smaller amount.
- Members appear only once a paid bill with their number is saved.
- Points cannot be expired or adjusted by hand yet.
