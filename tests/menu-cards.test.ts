import { describe, expect, it } from 'vitest';
import { filterMenuCardData, removeMenuCardData } from '@/lib/menuCards';
import type { MenuCategory, MenuItem } from '@/types';

const categories: MenuCategory[] = [
  { id: 'main-empty', name: 'EMPTY', sort_order: 0, menu_card: 'Main Menu' },
  { id: 'shared', name: 'DRINKS', sort_order: 1, menu_card: 'Main Menu' },
  { id: 'drinks', name: 'DRINKS', sort_order: 1, menu_card: 'Drinks Menu' },
  { id: 'legacy', name: 'LEGACY', sort_order: 2 },
];

const menuItems: MenuItem[] = [
  { id: 'main-item', category_id: 'shared', menu_card: 'Main Menu', name: 'Meal', price: 100, is_available: true, stock: 5 },
  { id: 'old-drink', category_id: 'shared', menu_card: 'Drinks Menu', name: 'Tea', price: 20, is_available: true, stock: 5 },
  { id: 'new-drink', category_id: 'drinks', menu_card: 'Drinks Menu', name: 'Coffee', price: 30, is_available: true, stock: 5 },
  { id: 'legacy-item', category_id: 'legacy', name: 'Old item', price: 40, is_available: true, stock: 5 },
];

describe('menu card data scope', () => {
  it('shows active-card items and legacy categories they reference', () => {
    const result = filterMenuCardData(categories, menuItems, 'Drinks Menu');

    expect(result.menuItems.map((item) => item.id)).toEqual(['old-drink', 'new-drink']);
    expect(result.categories.map((category) => category.id)).toEqual(['shared', 'drinks']);
  });

  it('replaces only the selected card and keeps categories used by other cards', () => {
    const result = removeMenuCardData(categories, menuItems, 'Drinks Menu');

    expect(result.menuItems.map((item) => item.id)).toEqual(['main-item', 'legacy-item']);
    expect(result.categories.map((category) => category.id)).toEqual(['main-empty', 'shared', 'legacy']);
  });

  it('treats untagged legacy records as Main Menu only', () => {
    const result = filterMenuCardData(categories, menuItems, 'Main Menu');
    expect(result.menuItems.map((item) => item.id)).toEqual([
      'main-item',
      'legacy-item',
    ]);
    expect(result.categories.map((category) => category.id)).toEqual(['main-empty', 'shared', 'legacy']);
  });
});
