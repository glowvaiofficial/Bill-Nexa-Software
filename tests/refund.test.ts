import { describe, it, expect } from 'vitest';
import { maxRefundable, refundFor } from '@/lib/refund';

const bill = (discount: number, tax: number) => ({
  items: [{ price: 100, qty: 1 }, { price: 100, qty: 1 }],
  discount,
  tax,
});

describe('refundFor', () => {
  it('refunds list price plus GST when there was no discount', () => {
    const r = refundFor(bill(0, 10), [{ index: 0, qty: 1 }]);
    expect(r.total).toBe(105); // 100 + half of the 10 GST
    expect(r.maxRefundable).toBe(210);
  });

  it('refunds only what was paid when the bill had a discount (it used to refund the full list price)', () => {
    // Items 200, discount 50, GST 7.50 on the discounted 150: the customer paid 157.50 for the items.
    const r = refundFor(bill(50, 7.5), [{ index: 0, qty: 1 }]);
    expect(r.total).toBe(78.75);
    expect(r.maxRefundable).toBe(157.5);
  });

  it('refunds exactly the amount paid when everything is returned', () => {
    const r = refundFor(bill(50, 7.5), [{ index: 0, qty: 1 }, { index: 1, qty: 1 }]);
    expect(r.total).toBe(157.5);
  });

  it('makes the lines add up to the total, with any odd paisa on the last line', () => {
    const order = { items: [{ price: 33.33, qty: 1 }, { price: 33.33, qty: 1 }, { price: 33.34, qty: 1 }], discount: 10, tax: 4.17 };
    const r = refundFor(order, [{ index: 0, qty: 1 }, { index: 1, qty: 1 }, { index: 2, qty: 1 }]);
    expect(Math.round(r.lines.reduce((s, l) => s + l.amount, 0) * 100)).toBe(Math.round(r.total * 100));
    expect(r.total).toBe(maxRefundable(order));
  });

  it('prorates by quantity', () => {
    const order = { items: [{ price: 50, qty: 4 }], discount: 20, tax: 9 }; // 200 - 20 + 9 = 189 paid
    expect(refundFor(order, [{ index: 0, qty: 1 }]).total).toBe(47.25);
    expect(refundFor(order, [{ index: 0, qty: 4 }]).total).toBe(189);
  });

  it('ignores picks that are not on the bill or not whole positive quantities', () => {
    const r = refundFor(bill(0, 0), [{ index: 5, qty: 1 }, { index: 0, qty: 0 }, { index: 0, qty: -1 }, { index: 0, qty: 1.5 }]);
    expect(r.lines).toHaveLength(0);
    expect(r.total).toBe(0);
  });

  it('never refunds more than was paid, even with a discount bigger than the bill', () => {
    const r = refundFor({ items: [{ price: 100, qty: 1 }], discount: 500, tax: 0 }, [{ index: 0, qty: 1 }]);
    expect(r.total).toBe(0);
    expect(r.maxRefundable).toBe(0);
  });

  it('handles an empty bill', () => {
    expect(refundFor({ items: [], discount: 0, tax: 0 }, [{ index: 0, qty: 1 }]).total).toBe(0);
  });
});
