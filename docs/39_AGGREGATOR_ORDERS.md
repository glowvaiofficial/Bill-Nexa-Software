# 39. Zomato and Swiggy Orders

## What it does

The outlet records orders received from Zomato or Swiggy. Each order goes to Ongoing Orders and the kitchen. The page shows today's gross, commission and net per platform.

## Where it lives

- Page: [app/aggregators/page.tsx](../app/aggregators/page.tsx) (Grow Your Business → Zomato & Swiggy)
- Data: an order with `source: aggregator`, `platform`, `external_id`, `commission_pct`

## Duplicate protection

Before saving, the page checks whether the platform order ID already exists for the outlet. If it does, the order is refused.

## How to use

1. Choose the platform.
2. Enter the platform's order ID exactly as shown in the platform's app.
3. Optionally enter the customer name and a note for the kitchen.
4. Set the commission percentage the platform takes.
5. Add each dish and quantity. The total is calculated.
6. Record order.

## Limits

- Orders are entered by hand. Automatic import needs partner API access from Zomato and Swiggy, which only the outlet can apply for.
- Payments are assumed to be prepaid by the platform.
- Commission is a percentage the outlet enters; it is not fetched from the platform.
