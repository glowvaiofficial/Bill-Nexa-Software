# 38. Online Ordering

## What it does

Each outlet has a public ordering page. Customers browse the menu, add items, enter their name and mobile, and choose pick-up or delivery. The order arrives at the outlet's Ongoing Orders and on the kitchen display, with the price worked out by the server.

## Where it lives

- Customer page: [app/order/[outletId]/page.tsx](../app/order/%5BoutletId%5D/page.tsx)
- Order route: [app/api/online-order/route.ts](../app/api/online-order/route.ts)
- Outlet details and switches: System Settings and Restaurant Profile ([15](15_SETTINGS.md)), saved to `public_outlets`
- Owner's link: Offers and Coupons page ([app/marketing/page.tsx](../app/marketing/page.tsx)) and the Your Public Links card in Settings
- Rules: online orders can only be created by the server route. See [21](21_SECURITY_AND_RULES.md).

## Order flow

1. The customer opens `/order/<outlet id>`.
2. The page loads the outlet name, phone and address, its delivery setting, and the menu (categories and items marked available).
3. The customer adds items and fills in name, a 10-digit mobile and, for delivery, an address.
4. The page sends the order to `/api/online-order`. The server checks the outlet, prices every line from the outlet's own menu, and applies the rules below. It then writes an order (status pending, payment cash on collection) and a kitchen ticket.
5. The customer sees an order number. A refused order shows the reason.

## Rules the server applies

| Rule | Result when broken |
|---|---|
| Outlet must exist | Not taking online orders |
| Online ordering switched off in Settings | "Online ordering is paused" |
| Delivery switched off and delivery chosen | "Delivery is not available. Please choose pick up." |
| Total below the minimum online order | "The minimum online order is ₹…" |
| An item is off or no longer on the menu | "Some items are no longer available." |
| Quantity not between 1 and 50, or more than 50 lines | "Add something to your order first." (or a field message) |
| More than 10 orders in 10 minutes from one device | 429, "Too many requests" |

Prices and totals come from the outlet's menu. What the browser sends about money is ignored.

## How to use (owner)

1. Settings → Restaurant Profile: enter the outlet name, phone and address, and save.
2. Settings → System Settings → Online ordering and table QR: set accepting orders, delivery and the minimum order.
3. Settings → Restaurant Profile → Your Public Links: open or copy the online ordering link and share it.
4. Watch Ongoing Orders and the Kitchen Display for incoming orders.
5. Mark cash collected when the customer pays.

## Limits

- Full price only; half and full portions are not offered online.
- Payment is taken on collection or delivery only. There is no online payment.
- The rate limit is per device IP, so customers on the same network share it.
- Online ordering needs the server key set on Vercel; without it, orders show "not configured" (see [44](44_RUNBOOK.md)).
- The outlet must save its profile once for its name and address to appear on the page.
