# 04. Menu Dashboard

## Where it lives

- Page: [app/menu-dashboard/page.tsx](../app/menu-dashboard/page.tsx)
- Item form: [app/menu-dashboard/components/modals/AddItemModal.tsx](../app/menu-dashboard/components/modals/AddItemModal.tsx)
- Photo import: see [25](25_MENU_PHOTO_IMPORT.md)
- Sync: menu listeners in [lib/store.tsx](../lib/store.tsx)

## Purpose

The menu dashboard is where the owner keeps the outlet's menu: menu cards, categories, dishes, prices and portions. The same menu drives the POS, the table QR menu and the online ordering page.

## Where the menu lives

- The menu is stored in the cloud under the outlet (`menu_categories`, `menu_items`). Every device sees the same menu.
- An outlet with no menu shows an empty dashboard with a **Load Sample Menu** button. Nothing is added automatically. The sample is added only when the owner asks for it.
- Changes save straight away. Deleting a category also deletes its dishes.

## Adding and editing dishes

Each dish has:

- Name, category, full price, and an optional half price (for `1 Person` and `2 Persons`).
- Image (optional).
- **Prepared at:** Kitchen or Bar. Tickets for the dish print and display at that station (see [32](32_KITCHEN_DISPLAY.md)). Defaults to Kitchen.
- Availability: on or off. An off dish is hidden from the POS, the table menu and the online page.

## Menu cards and categories

- Several menu cards can exist (for example Main Menu, Beverages). Pick the active card at the top.
- Categories are ordered; their order sets the order on the POS and the guest menu.

## Importing from a photo

Use **Bulk upload** to read a printed menu. The owner reviews the result, then chooses **Append** (keep existing dishes) or **Replace** (clear the card first). Replace clears the old dishes once and shows the new ones once.

## Limits

- Photo import depends on the server reading service; see [25](25_MENU_PHOTO_IMPORT.md).
- Dish stock for retail products is managed in [34](34_RETAIL_PRODUCTS.md), not here.
- The guest menu and the online page show only dishes that are on and in the outlet's own menu.
