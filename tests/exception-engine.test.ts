import { describe, it, expect } from 'vitest';
import { runExceptionChecks, staffPerformance, istHour, ExDay } from '@/lib/exceptionEngine';

// IST is UTC+5:30, so 14:00 IST is 08:30 UTC.
const at = (hourIst: number) => `2026-10-20T${String((hourIst - 6 + 24) % 24).padStart(2, '0')}:30:00.000Z`;

function day(partial: Partial<ExDay>): ExDay {
  return { orders: [], voids: [], discounts: [], refunds: [], historicalCashRatio: null, ...partial };
}

describe('exception checks', () => {
  it('a quiet day raises nothing', () => {
    const d = day({ orders: [{ staff: 'Raju', total: 300, payment: 'cash', at: at(12) }] });
    expect(runExceptionChecks(d)).toEqual([]);
  });

  it('flags a cashier who voids more than 5% of bills, with at least 2 voids', () => {
    const orders = Array.from({ length: 20 }, () => ({ staff: 'Raju', total: 200, payment: 'upi', at: at(12) }));
    const voids = [{ staff: 'Raju', amount: 200, at: at(12) }, { staff: 'Raju', amount: 300, at: at(13) }];
    const found = runExceptionChecks(day({ orders, voids }));
    expect(found.map((e) => e.type)).toContain('high_void_rate');
    expect(found.find((e) => e.type === 'high_void_rate')?.amount).toBe(500);
  });

  it('a single void is not a pattern', () => {
    const orders = [{ staff: 'Raju', total: 200, payment: 'upi', at: at(12) }];
    const voids = [{ staff: 'Raju', amount: 200, at: at(12) }];
    expect(runExceptionChecks(day({ orders, voids }))).toEqual([]);
  });

  it('flags a cashier whose average bill is 30% below the rest', () => {
    const orders = [
      ...Array.from({ length: 3 }, () => ({ staff: 'Raju', total: 100, payment: 'cash', at: at(12) })),
      ...Array.from({ length: 3 }, () => ({ staff: 'Priya', total: 400, payment: 'cash', at: at(12) })),
    ];
    const found = runExceptionChecks(day({ orders }));
    const low = found.find((e) => e.type === 'low_avg_bill');
    expect(low?.staff).toBe('Raju');
  });

  it('flags discounts bunched between 2 PM and 4 PM', () => {
    const discounts = [
      { staff: 'Raju', amount: 50, at: at(14) },
      { staff: 'Raju', amount: 50, at: at(15) },
      { staff: 'Raju', amount: 50, at: at(15) },
      { staff: 'Raju', amount: 50, at: at(14) },
      { staff: 'Raju', amount: 50, at: at(11) },
    ];
    expect(runExceptionChecks(day({ discounts })).map((e) => e.type)).toContain('suspicious_discount_timing');
  });

  it('needs at least three discounts before judging their timing', () => {
    const discounts = [{ staff: 'Raju', amount: 50, at: at(14) }, { staff: 'Raju', amount: 50, at: at(15) }];
    expect(runExceptionChecks(day({ discounts })).map((e) => e.type)).not.toContain('suspicious_discount_timing');
  });

  it('flags a cash share 30% below the usual ratio, only with history', () => {
    const orders = [
      { staff: 'Raju', total: 100, payment: 'cash', at: at(12) },
      { staff: 'Raju', total: 900, payment: 'upi', at: at(12) },
    ];
    expect(runExceptionChecks(day({ orders, historicalCashRatio: 0.5 })).map((e) => e.type)).toContain('cash_sales_drop');
    expect(runExceptionChecks(day({ orders, historicalCashRatio: null })).map((e) => e.type)).not.toContain('cash_sales_drop');
  });

  it('flags a customer refunded three times for ₹1,000 or more as critical', () => {
    const refunds = [
      { customer: 'Anil', amount: 400, at: at(12) },
      { customer: 'Anil', amount: 400, at: at(12) },
      { customer: 'Anil', amount: 300, at: at(12) },
    ];
    const found = runExceptionChecks(day({ refunds }));
    expect(found.find((e) => e.type === 'repeat_refund')?.severity).toBe('critical');
  });

  it('staff performance adds up each cashier', () => {
    const perf = staffPerformance(day({
      orders: [{ staff: 'Raju', total: 200, payment: 'cash', at: at(12) }],
      voids: [{ staff: 'Raju', amount: 50, at: at(12) }],
      discounts: [{ staff: 'Raju', amount: 20, at: at(12) }],
    }));
    expect(perf).toEqual([{ staff: 'Raju', orders: 1, voids: 1, discounts: 20, discountCount: 1, cash: 200 }]);
  });

  it('reads the hour on the outlet clock', () => {
    expect(istHour(at(14))).toBe(14);
  });
});
