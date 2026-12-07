# 08. Raw Materials

## Where it lives

- Page: [app/raw-materials/page.tsx](../app/raw-materials/page.tsx)
- Deduction on sale: `ingredientUse` in [lib/store.tsx](../lib/store.tsx)

## Purpose

Raw materials are the outlet's ingredients (rice, chicken, oil, spices and so on). The page keeps the quantity on hand, warns when stock is low, and takes ingredients out as dishes sell.

## Where the data lives

Raw materials are stored in the cloud under the outlet (`raw_materials`), so every device sees the same quantities.

## Adding and updating

- Add a material with its unit and minimum level.
- Add stock when a delivery arrives.
- Change a quantity by hand for a count correction.

## Automatic deduction on sale

When a bill is placed, each matching ingredient is reduced inside a transaction:

| Ingredient name contains | Dish name contains | Used per dish |
|---|---|---|
| rice or biryani | rice or biryani | 0.20 units |
| chicken | chicken | 0.25 units |
| oil | fried, noodles or chilli | 0.05 units |
| spices or masala | biryani, curry or chilli | 0.02 units |

**Important:** deduction works on these name matches, not on a recipe. A dish that matches no rule uses no ingredients. A new ingredient or dish type needs a rule added in code, or a recipe feature (see [43](43_OPEN_ITEMS.md)). Compare the quantities with the physical count after the first week of sales.

## Low-stock alerts

- A material at or below its minimum appears in Notifications as attention, and as urgent when it reaches zero.

## Limits

- The units per dish are fixed in code, not set by the owner.
- Dish names that do not contain the words above are not deducted.
