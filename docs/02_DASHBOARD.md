# 02. Dashboard

## Where it lives

- Page: [app/dashboard/page.tsx](../app/dashboard/page.tsx)
- Route guard: [components/layout/AppShell.tsx](../components/layout/AppShell.tsx)

## Purpose

The dashboard is the owner's first screen. It summarises today's trading for the signed-in outlet: sales, bills, kitchen load, tables, stock alerts and cash. Every figure comes from the same outlet data the POS writes, so it updates as bills are placed on any device.

## Access

- Any signed-in owner or staff member whose role allows the page (see [46](46_PERMISSIONS_MATRIX.md)).
- A signed-out visitor is sent to `/login`. There is no separate passcode.

## What it shows

- Today's sales and bill count.
- Open kitchen orders (new and cooking).
- Occupied tables against the total.
- Low-stock and expiry alerts, with a link to Notifications.
- Cash position from the drawer.
- Recent orders with status.

## Refresh

- The page counts down from 5 minutes and refreshes its figures when the count reaches zero.
- The refresh button updates the figures at once and restarts the countdown.
- Live changes from other devices appear as soon as they are saved; the countdown only governs the summary calculation.

## Limits

- Figures use the device's date. An outlet that closes after midnight will see the next day's totals early (see [43](43_OPEN_ITEMS.md)).
- Offline, the page shows the last figures it had and stops updating.
