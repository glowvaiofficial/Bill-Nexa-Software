import { describe, it, expect } from 'vitest';
import { evaluateCoupon } from '@/lib/coupons';
import type { Coupon } from '@/types';

const base: Coupon = {
  id: 'c1',
  owner_id: 'o1',
  code: 'SAVE10',
  type: 'percent',
  value: 10,
  min_order: 200,
  valid_until: '2099-12-31',
  max_uses: null,
  uses: 0,
  active: true,
  created_at: '2026-01-01T00:00:00.000Z',
};

describe('evaluateCoupon', () => {
  it('gives a percentage discount above the minimum bill', () => {
    const r = evaluateCoupon(base, 500, '2026-06-01');
    expect(r.ok).toBe(true);
    expect(r.discount).toBe(50);
  });

  it('refuses a bill below the minimum', () => {
    const r = evaluateCoupon(base, 150, '2026-06-01');
    expect(r.ok).toBe(false);
    expect(r.message).toContain('Minimum bill');
  });

  it('refuses an expired coupon', () => {
    const r = evaluateCoupon({ ...base, valid_until: '2026-01-01' }, 500, '2026-06-01');
    expect(r.ok).toBe(false);
    expect(r.message).toContain('expired');
  });

  it('refuses a paused coupon', () => {
    const r = evaluateCoupon({ ...base, active: false }, 500, '2026-06-01');
    expect(r.ok).toBe(false);
  });

  it('refuses once the use limit is reached', () => {
    const r = evaluateCoupon({ ...base, max_uses: 5, uses: 5 }, 500, '2026-06-01');
    expect(r.ok).toBe(false);
    expect(r.message).toContain('used up');
  });

  it('never gives a flat discount larger than the bill', () => {
    const r = evaluateCoupon({ ...base, type: 'flat', value: 900, min_order: 0 }, 300, '2026-06-01');
    expect(r.discount).toBe(300);
  });
});
