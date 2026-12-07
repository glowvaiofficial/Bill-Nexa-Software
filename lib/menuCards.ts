import type { MenuCategory, MenuItem } from '@/types';

export const DEFAULT_MENUS = ['Main Menu', 'Combos Menu', 'Beverages Menu'] as const;
export const DEFAULT_MENU_CARD = DEFAULT_MENUS[0];

export function belongsToMenuCard(menuCard: string | undefined, targetMenuCard: string): boolean {
  return (menuCard || DEFAULT_MENU_CARD) === targetMenuCard;
}

export function filterMenuCardData(
  categories: MenuCategory[],
  menuItems: MenuItem[],
  targetMenuCard: string,
): { categories: MenuCategory[]; menuItems: MenuItem[] } {
  const scopedItems = menuItems.filter((item) => belongsToMenuCard(item.menu_card, targetMenuCard));
  const usedCategoryIds = new Set(scopedItems.map((item) => item.category_id));
  const categoriesWithItems = new Set(menuItems.map((item) => item.category_id));

  return {
    categories: categories.filter(
      (category) => usedCategoryIds.has(category.id) ||
        (belongsToMenuCard(category.menu_card, targetMenuCard) && !categoriesWithItems.has(category.id)),
    ),
    menuItems: scopedItems,
  };
}

export function removeMenuCardData(
  categories: MenuCategory[],
  menuItems: MenuItem[],
  targetMenuCard: string,
): { categories: MenuCategory[]; menuItems: MenuItem[] } {
  const remainingItems = menuItems.filter((item) => !belongsToMenuCard(item.menu_card, targetMenuCard));
  const categoriesUsedElsewhere = new Set(remainingItems.map((item) => item.category_id));

  return {
    categories: categories.filter(
      (category) => !belongsToMenuCard(category.menu_card, targetMenuCard) || categoriesUsedElsewhere.has(category.id),
    ),
    menuItems: remainingItems,
  };
}
