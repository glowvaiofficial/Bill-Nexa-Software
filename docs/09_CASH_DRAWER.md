# 09. Cash Drawer

## Where it lives

- Page: [app/cash-drawer/page.tsx](../app/cash-drawer/page.tsx)
- Close of day: [app/z-report/page.tsx](../app/z-report/page.tsx) (see [33](33_Z_REPORT_SHIFTS_VOIDS.md))

## Purpose

The cash drawer tracks the cash in the till: the opening float, cash taken from sales, money paid out, and the balance that should be in the drawer.

## Where the data lives

Cash entries are stored in the cloud under the outlet (`cash_drawer`), so entries made on one device show on the others.

## What goes in

- **Cash sales:** every bill paid in cash adds an entry automatically. For a split bill, only the cash part is recorded (see [29](29_SPLIT_BILLS.md)).
- **Manual cash in:** the opening float, owner top-ups, or other money put into the drawer.
- **Manual cash out:** petty cash or payouts.
- **Returns:** a cash refund is recorded as cash out (see [36](36_RETURNS_REFUNDS.md)).

## Balance

Expected cash = opening float + cash in − cash out.

## Closing the day

The Z-report compares the expected cash with the cash counted. The difference is kept with the shift and shows in Notifications as over or short.

## Limits

- No allowed-variance rule yet (see [43](43_OPEN_ITEMS.md)).
- No cash float target or manager approval on cash out.
- Entries use the device's date.
