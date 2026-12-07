# 11. Due Customers (Khata)

## Where it lives

- Page: [app/due-customers/page.tsx](../app/due-customers/page.tsx)
- Credit at the POS: [03](03_PLACE_ORDER_POS.md)

## Purpose

The khata is the outlet's credit book. A customer can take food on credit ("due"); the balance is recorded here until they pay it off.

## Where the data lives

Customers and their balances are stored in the cloud under the outlet (`customers`), so the same balances show on every device.

## Three tabs

1. **Due customers:** only customers who owe money, with their balance and a total outstanding figure.
2. **All customers:** the full list, searchable by name or phone, with Add Customer.
3. **Feedback:** notes and ratings recorded for customers.

## Taking a credit bill

On the POS, choose **Due** as the payment. The bill is added to the customer's balance, and no cash entry is made.

## Settling a balance

Use **Settle** on a customer and enter the amount paid. Cash received is recorded in the cash drawer (see [09](09_CASH_DRAWER.md)).

## Limits

- There is no credit limit field; a customer can owe any amount.
- Search by phone before adding a customer, to avoid duplicates. The app does not block a duplicate phone.
- Balances are updated with an atomic increment; a settlement reads the device's copy of the balance (see [49](49_RATE_LIMITS_AND_CONCURRENCY.md)).
