# 32. Kitchen Display

## What it does

A live screen for the kitchen. Every order with items becomes a ticket. Tickets move from New to Cooking to Ready, and Ready tickets leave the screen.

## Where it lives

- Screen: [app/kitchen/page.tsx](../app/kitchen/page.tsx)
- Ticket type: `KitchenTicket` in [types/index.ts](../types/index.ts)
- Created by:
  - POS orders: `placeCurrentOrder` in [lib/store.tsx](../lib/store.tsx)
  - Guest table rounds: [app/api/table/add-items/route.ts](../app/api/table/add-items/route.ts)
  - Online orders: [app/order/[outletId]/page.tsx](../app/order/%5BoutletId%5D/page.tsx)
  - Zomato and Swiggy entries: [app/aggregators/page.tsx](../app/aggregators/page.tsx)
- Data: `kitchen_tickets` collection

## What a ticket shows

Table number (or order number), order type, source (guest app for QR orders), age in minutes, items with quantities, a half-portion marker, and any note.

## Behaviour

- New tickets appear within moments and play a short chime (the chime can be switched off on the screen).
- A ticket older than 15 minutes turns red.
- **Start cooking** moves a ticket to Cooking and records the time.
- **Ready to serve** removes it from the screen and records the time.

## How to use

1. Open Kitchen Display (sidebar). Keep it open on the kitchen screen.
2. Tap Start cooking when a dish begins.
3. Tap Ready to serve when it leaves the kitchen.
4. A staff member with the Kitchen role can use this screen alone.

## Limits

- One screen for the whole kitchen. Separate stations (grill, bar) are not supported.
- The screen only shows tickets for the signed-in outlet; it needs to stay open in a browser.

## Stations: kitchen and bar

- Each dish is set to **Kitchen** or **Bar** on the menu dashboard. Kitchen is the default.
- Each ticket line carries the station of its dish. POS, QR and online orders all write it.
- The screen has three filters: **All stations**, **Kitchen** and **Bar**. Under a filter, only the tickets and lines for that station show. A ticket with no line for the chosen station is hidden.
- Use one screen per station, or one screen on All stations for a small outlet.

## Limits

- The station is set per dish, not per order. A dish cannot be split between stations.
- The chime sounds for every new ticket, including one the station filter hides. Turn the sound off on a screen that should stay quiet.
- Kitchen tickets printed from the POS are not split by station yet; see [43](43_OPEN_ITEMS.md).
