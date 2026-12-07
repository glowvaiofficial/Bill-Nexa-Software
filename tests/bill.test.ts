import { describe, it, expect } from 'vitest';
import { computeBill, percentOf, serviceCharge, subtotalOf, toPaise } from '@/lib/bill';

describe('computeBill', () => {
  it('adds GST to the subtotal when there is no discount', () => {
    const b = computeBill({ subtotal: 175, taxPercent: 5 });
    expect(b).toMatchObject({ subtotal: 175, discount: 0, taxable: 175, tax: 8.75, total: 183.75 });
  });

  it('charges GST on the price AFTER discount (it used to be charged before)', () => {
    const b = computeBill({ subtotal: 200, discount: 50, taxPercent: 5 });
    expect(b.taxable).toBe(150);
    expect(b.tax).toBe(7.5);
    expect(b.total).toBe(157.5); // the old way gave 160: 200 + 10 - 50
  });

  it('splits GST into CGST and SGST that always add up to the tax', () => {
    const odd = computeBill({ subtotal: 175, taxPercent: 5 }); // 875 paise: odd
    expect(odd.cgst + odd.sgst).toBeCloseTo(odd.tax, 10);
    expect(odd.cgst).toBe(4.38);
    expect(odd.sgst).toBe(4.37);
    const even = computeBill({ subtotal: 200, taxPercent: 5 });
    expect(even.cgst).toBe(5);
    expect(even.sgst).toBe(5);
  });

  it('handles a fractional GST rate and rounds half up to the paisa', () => {
    expect(computeBill({ subtotal: 10.1, taxPercent: 2.5 }).tax).toBe(0.25); // 25.25 paise
    expect(computeBill({ subtotal: 10.2, taxPercent: 2.5 }).tax).toBe(0.26); // 25.5 paise, half up
    expect(computeBill({ subtotal: 100, taxPercent: 2.5 }).tax).toBe(2.5);
  });

  it('never lets a discount exceed the subtotal', () => {
    const b = computeBill({ subtotal: 100, discount: 500, taxPercent: 5 });
    expect(b.discount).toBe(100);
    expect(b.tax).toBe(0);
    expect(b.total).toBe(0);
  });

  it('ignores negative discounts, extra charges and tips (they cannot act as a hidden discount)', () => {
    const b = computeBill({ subtotal: 100, discount: -20, extraCharges: -30, tips: -10, taxPercent: 5 });
    expect(b).toMatchObject({ discount: 0, extraCharges: 0, tips: 0, tax: 5, total: 105 });
  });

  it('adds extra charges and tips after tax, untaxed', () => {
    const b = computeBill({ subtotal: 100, taxPercent: 5, extraCharges: 10, tips: 5 });
    expect(b.tax).toBe(5);
    expect(b.total).toBe(120);
  });

  it('treats NaN, undefined and text as zero instead of poisoning the total', () => {
    const b = computeBill({ subtotal: 100, discount: NaN, taxPercent: Number('abc'), extraCharges: undefined, tips: 'x' as unknown as number });
    expect(b.total).toBe(100);
    expect(Number.isFinite(b.total)).toBe(true);
  });

  it('has no floating point noise', () => {
    expect(computeBill({ subtotal: 0.1 + 0.2 }).total).toBe(0.3);
    const b = computeBill({ subtotal: 100.1, discount: 0.2, taxPercent: 12, extraCharges: 0.1 });
    for (const v of Object.values(b)) expect(Math.round(v * 100)).toBeCloseTo(v * 100, 6);
    // taxable 99.90, GST 12% = 11.988 -> 11.99, plus 0.10 packaging
    expect(b.taxable).toBe(99.9);
    expect(b.tax).toBe(11.99);
    expect(b.total).toBe(111.99);
  });

  it('never produces a negative total, whatever the inputs', () => {
    for (const subtotal of [0, 1, 99.99, 1e6]) {
      for (const discount of [-5, 0, 10, 1e9]) {
        expect(computeBill({ subtotal, discount, taxPercent: 18, extraCharges: -1, tips: -1 }).total).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('keeps tax + taxable + extras + tips equal to the total for many random bills', () => {
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < 2000; i++) {
      const input = {
        subtotal: Math.round(rnd() * 100000) / 100,
        discount: Math.round(rnd() * 50000) / 100,
        taxPercent: [0, 5, 12, 18, 28, 2.5][Math.floor(rnd() * 6)],
        extraCharges: Math.round(rnd() * 1000) / 100,
        tips: Math.round(rnd() * 500) / 100,
      };
      const b = computeBill(input);
      const sum = toPaise(b.taxable) + toPaise(b.tax) + toPaise(b.extraCharges) + toPaise(b.tips);
      expect(toPaise(b.total)).toBe(sum);
      expect(toPaise(b.cgst) + toPaise(b.sgst)).toBe(toPaise(b.tax));
      expect(toPaise(b.discount)).toBeLessThanOrEqual(toPaise(b.subtotal));
    }
  });
});

describe('bill helpers', () => {
  it('adds up lines in paise', () => {
    expect(subtotalOf([{ price: 0.1, qty: 3 }, { price: 99.95, qty: 2 }])).toBe(200.2);
    expect(subtotalOf([])).toBe(0);
    expect(subtotalOf([{ price: 10, qty: NaN }])).toBe(0);
  });

  it('works out a percentage discount to the paisa, held between 0 and 100', () => {
    expect(percentOf(199, 10)).toBe(19.9);
    expect(percentOf(100, 150)).toBe(100);
    expect(percentOf(100, -5)).toBe(0);
    expect(percentOf(100, NaN)).toBe(0);
  });

  it('works out the service charge', () => {
    expect(serviceCharge(200, 5)).toBe(10);
    expect(serviceCharge(175, 5)).toBe(8.75);
    expect(serviceCharge(100, -3)).toBe(0);
  });
});
