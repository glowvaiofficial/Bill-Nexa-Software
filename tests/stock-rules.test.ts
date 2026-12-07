import { describe, it, expect } from 'vitest';
import { isStockTracked, sellBlockReason } from '@/lib/stockRules';

const dish = (extra = {}) => ({ id: 'm1', name: 'Biryani', ...extra });

describe('sellBlockReason', () => {
  it('sells a normal dish that nobody set up for stock tracking, whatever its stock number', () => {
    expect(sellBlockReason(dish(), 0)).toBeNull();
    expect(sellBlockReason(dish({ stock: 0 }), 0)).toBeNull();
    expect(sellBlockReason(dish({ track_stock: false, stock: 0 }), 5)).toBeNull();
    expect(sellBlockReason(dish({ is_available: true }), 0)).toBeNull();
  });

  it('refuses an item the owner switched off, and is not fooled by a missing flag', () => {
    expect(sellBlockReason(dish({ is_available: false }), 0)).toBe('Biryani is unavailable.');
    expect(sellBlockReason(dish({ is_available: undefined }), 0)).toBeNull();
  });

  it('counts stock only for items set to be tracked', () => {
    expect(sellBlockReason(dish({ track_stock: true, stock: 3 }), 0)).toBeNull();
    expect(sellBlockReason(dish({ track_stock: true, stock: 0 }), 0)).toBe('Biryani is out of stock.');
  });

  it('allows up to the stock left, counting what is already on the bill', () => {
    const tracked = dish({ track_stock: true, stock: 3 });
    expect(sellBlockReason(tracked, 2)).toBeNull();
    expect(sellBlockReason(tracked, 3)).toBe('Biryani is out of stock.');
    expect(sellBlockReason(tracked, 1, 3)).toBe('Only 2 of Biryani left.');
    expect(sellBlockReason(tracked, 0, 3)).toBeNull();
  });

  it('always counts retail products', () => {
    const product = { id: 'prod-abc', name: 'Biscuits', stock: 2 };
    expect(isStockTracked(product)).toBe(true);
    expect(sellBlockReason(product, 1)).toBeNull();
    expect(sellBlockReason(product, 2)).toBe('Biscuits is out of stock.');
    expect(sellBlockReason({ ...product, stock: undefined }, 0)).toBe('Biscuits is out of stock.');
  });

  it('never blocks an item typed in at the till', () => {
    expect(sellBlockReason({ id: 'temp-1', name: 'Custom', is_available: false, stock: 0, track_stock: true }, 9)).toBeNull();
  });

  it('treats a bad stock number as none left for a tracked item', () => {
    for (const stock of [NaN, -4, undefined]) expect(sellBlockReason(dish({ track_stock: true, stock }), 0)).toBe('Biryani is out of stock.');
  });
});
