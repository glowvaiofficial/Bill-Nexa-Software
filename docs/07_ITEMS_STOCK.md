# 07. Items and Dish Stock

## Where it lives

- Page: [app/items-stock/page.tsx](../app/items-stock/page.tsx)
- Menu items: [04](04_MENU_DASHBOARD.md)

## Purpose

This page controls how many portions of each dish can be sold. It is for dishes that run out by count, such as a limited special, rather than for ingredients (see [08](08_RAW_MATERIALS.md)).

## Two tabs

1. **Stock entry:** dishes grouped by category, with their current portion count. Add stock with a refill button or set an exact count.
2. **Report:** for each dish, the opening count, portions added, portions sold and the closing count, for the period chosen.

## Availability

- Setting a dish to unavailable, or its count to 0, greys it out on the POS, the table menu and the online page. It cannot be added to a bill.
- Turning the count back up makes it sellable again.

## Limits

- Stock counts are per dish and do not know about ingredients. Selling a dish does not deduct its ingredients here; ingredient deduction is covered in [08](08_RAW_MATERIALS.md).
- Counts are shared across devices.
