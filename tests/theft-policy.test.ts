import { describe, it, expect } from 'vitest';
import { voidNeedsApproval, discountNeedsApproval } from '@/lib/theftPolicy';

describe('bill void approval by outlet', () => {
  it('small outlets void without a PIN by default', () => {
    expect(voidNeedsApproval({ business_type: 'Cloud Kitchen', table_count: 0 })).toBe(false);
    expect(voidNeedsApproval({ business_type: 'Kirana / Grocery', table_count: 0 })).toBe(false);
    expect(voidNeedsApproval({ business_type: 'Food Truck / Stall', table_count: 2 })).toBe(false);
  });

  it('restaurants and bars keep the manager PIN by default', () => {
    expect(voidNeedsApproval({ business_type: 'Restaurant', table_count: 0 })).toBe(true);
    expect(voidNeedsApproval({ business_type: 'Bar & Pub', table_count: 4 })).toBe(true);
  });

  it('outlets with 10 or more tables keep the PIN whatever their type', () => {
    expect(voidNeedsApproval({ business_type: 'Cafe', table_count: 9 })).toBe(false);
    expect(voidNeedsApproval({ business_type: 'Cafe', table_count: 10 })).toBe(true);
  });

  it('the owner setting overrides the automatic rule', () => {
    expect(voidNeedsApproval({ void_approval: 'always', business_type: 'Cloud Kitchen', table_count: 0 })).toBe(true);
    expect(voidNeedsApproval({ void_approval: 'never', business_type: 'Restaurant', table_count: 30 })).toBe(false);
  });

  it('an unknown or missing setting falls back to automatic', () => {
    expect(voidNeedsApproval({ void_approval: 'bogus', business_type: 'Restaurant' })).toBe(true);
    expect(voidNeedsApproval(null)).toBe(false);
  });
});

describe('staff discount limit', () => {
  it('no limit set means any discount is free', () => {
    expect(discountNeedsApproval(null, 5000)).toBe(false);
    expect(discountNeedsApproval(undefined, 5000)).toBe(false);
  });

  it('a discount within the limit needs no approval', () => {
    expect(discountNeedsApproval(200, 200)).toBe(false);
    expect(discountNeedsApproval(200, 50)).toBe(false);
  });

  it('a discount above the limit needs approval', () => {
    expect(discountNeedsApproval(200, 201)).toBe(true);
  });

  it('a zero discount never needs approval', () => {
    expect(discountNeedsApproval(0, 0)).toBe(false);
  });
});
