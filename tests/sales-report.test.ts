import { describe, it, expect } from 'vitest';
import { computeBill, toPaise } from '@/lib/bill';
import {
  rangeFor, ordersIn, orderMoney, summarize, paymentParts, chartSeries, defaultChartMode, csvCell, salesCsv, gstr1Draft, rangeLabel,
} from '@/lib/salesReport';
import type { Order } from '@/types';

// Thursday 3 Dec 2026, 3pm, local time.
const NOW = new Date(2026, 11, 3, 15, 0, 0);
const at = (y: number, m: number, d: number, h = 12, min = 0, s = 0, ms = 0) => new Date(y, m - 1, d, h, min, s, ms).toISOString();

let n = 0;
// A bill made the way the POS makes it, at the given moment.
function bill(when: string, opts: { items?: [string, number, number][]; discount?: number; rate?: number; extras?: number; tips?: number; method?: string; type?: string; payments?: { method: string; amount: number }[]; credit?: boolean } = {}): Order {
  const items = (opts.items || [['Biryani', 1, 100]]).map(([name, qty, price]) => ({ id: `i${n++}`, menu_item_id: name, item_name: name, qty, price, variant: 'full' as const }));
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const b = computeBill({ subtotal, discount: opts.discount ?? 0, taxPercent: opts.rate ?? 5, extraCharges: opts.extras ?? 0, tips: opts.tips ?? 0 });
  return {
    id: `o${n++}`, order_number: `#${1000 + n}`, type: opts.type ?? 'takeaway', status: 'completed', payment_method: opts.method ?? 'cash',
    payments: opts.payments, total: b.total, tax: b.tax, cgst: b.cgst, sgst: b.sgst, tax_rate: opts.rate ?? 5, discount: b.discount,
    extra_charges: b.extraCharges, tips: b.tips, customer_name: 'Walk-in Guest', customer_phone: 'N/A', created_at: when, items, is_credit: opts.credit,
  } as unknown as Order;
}

describe('periods', () => {
  it('Today and Yesterday are exact days', () => {
    const t = rangeFor('Today', NOW);
    expect(new Date(t.from).getHours()).toBe(0);
    expect(new Date(t.to).getHours()).toBe(23);
    expect(new Date(t.from).getDate()).toBe(3);
    const y = rangeFor('Yesterday', NOW);
    expect(new Date(y.from).getDate()).toBe(2);
    expect(new Date(y.to).getDate()).toBe(2);
  });

  it('This Week starts on Monday; Last 7 Days is seven calendar days ending today', () => {
    const w = rangeFor('This Week', NOW);
    expect(new Date(w.from).getDay()).toBe(1);
    expect(new Date(w.from).getDate()).toBe(30); // Mon 30 Nov 2026
    expect(new Date(w.from).getMonth()).toBe(10);
    const l7 = rangeFor('Last 7 Days', NOW);
    expect(new Date(l7.from).getDate()).toBe(27);
    expect(new Date(l7.to).getDate()).toBe(3);
  });

  it('Sunday belongs to the week that began the Monday before', () => {
    const sunday = new Date(2026, 11, 6, 10, 0, 0);
    expect(new Date(rangeFor('This Week', sunday).from).getDate()).toBe(30);
  });

  it('This Month and Last Month are whole calendar months', () => {
    const m = rangeFor('This Month', NOW);
    expect(new Date(m.from).getDate()).toBe(1);
    expect(new Date(m.from).getMonth()).toBe(11);
    const last = rangeFor('Last Month', NOW);
    expect(new Date(last.from).getMonth()).toBe(10);
    expect(new Date(last.from).getDate()).toBe(1);
    expect(new Date(last.to).getMonth()).toBe(10);
    expect(new Date(last.to).getDate()).toBe(30);
    expect(new Date(last.to).getHours()).toBe(23);
  });

  it('Last Month works across a year end', () => {
    const jan = new Date(2027, 0, 15);
    const last = rangeFor('Last Month', jan);
    expect(new Date(last.from).getFullYear()).toBe(2026);
    expect(new Date(last.from).getMonth()).toBe(11);
    expect(new Date(last.to).getDate()).toBe(31);
  });

  it('Custom Range takes the two dates in either order, and falls back to today without both', () => {
    const r = rangeFor('Custom Range', NOW, { from: '2026-11-20', to: '2026-11-05' });
    expect(new Date(r.from).getDate()).toBe(5);
    expect(new Date(r.to).getDate()).toBe(20);
    const none = rangeFor('Custom Range', NOW, { from: '', to: '' });
    expect(new Date(none.from).getDate()).toBe(3);
    expect(rangeFor('Custom Range', NOW, { from: 'garbage', to: '2026-11-01' }).from).toBe(rangeFor('Today', NOW).from);
  });

  it('every period names its real span instead of a fixed date', () => {
    expect(rangeLabel(rangeFor('Today', NOW))).toMatch(/3 Dec 2026, 12:00 am to 3 Dec 2026, 11:59 pm/);
    expect(rangeLabel(rangeFor('Last Month', NOW))).toMatch(/1 Nov 2026.*to 30 Nov 2026/);
    expect(rangeLabel(rangeFor('All Time', NOW))).toBe('All time');
  });
});

describe('which orders fall in a period', () => {
  const orders = [
    bill(at(2026, 12, 3, 0, 0, 0, 0)), // first moment of today
    bill(at(2026, 12, 3, 23, 59, 59, 999)), // last moment of today
    bill(at(2026, 12, 2, 23, 59, 59, 999)), // yesterday
    bill(at(2026, 12, 4, 0, 0, 0, 0)), // tomorrow
    bill(at(2026, 11, 15)), // last month
    bill(at(2026, 10, 1)), // two months ago
  ];

  it('includes both edges of a day and nothing outside it', () => {
    expect(ordersIn(orders, rangeFor('Today', NOW))).toHaveLength(2);
    expect(ordersIn(orders, rangeFor('Yesterday', NOW))).toHaveLength(1);
  });

  it('Last Month no longer shows everything (it used to fall through to all orders)', () => {
    const r = ordersIn(orders, rangeFor('Last Month', NOW));
    expect(r).toHaveLength(1);
    expect(new Date(r[0].created_at).getMonth()).toBe(10);
  });

  it('Custom Range shows only its own days', () => {
    expect(ordersIn(orders, rangeFor('Custom Range', NOW, { from: '2026-11-01', to: '2026-11-30' }))).toHaveLength(1);
  });

  it('All Time shows every bill, and a voided or deleted one is never counted', () => {
    expect(ordersIn(orders, rangeFor('All Time', NOW))).toHaveLength(6);
    expect(ordersIn([...orders, { ...bill(at(2026, 12, 3)), is_deleted: true } as Order], rangeFor('Today', NOW))).toHaveLength(2);
  });
});

describe('an order broken into its parts', () => {
  it('splits a discounted bill into taxable value, GST, charges and tips that add up to the total', () => {
    const o = bill(at(2026, 12, 3), { items: [['A', 2, 100]], discount: 20, rate: 5, extras: 10, tips: 5 });
    const m = orderMoney(o);
    expect(m).toMatchObject({ subtotal: 20000, discount: 2000, taxable: 18000, tax: 900, extras: 1000, tips: 500, total: 20400, other: 0, rate: 5 });
    expect(m.cgst + m.sgst).toBe(m.tax);
  });

  it('keeps an old bill (GST worked out before the discount) adding up, by reporting the tax it recorded', () => {
    const legacy = { ...bill(at(2026, 12, 3), { items: [['A', 2, 100]] }), discount: 20, tax: 10, cgst: 5, sgst: 5, total: 190, extra_charges: 0, tips: 0 } as Order;
    const m = orderMoney(legacy);
    expect(m.taxable).toBe(18000);
    expect(m.tax).toBe(1000);
    expect(m.other).toBe(0);
  });

  it('shows any difference as "other" instead of hiding it', () => {
    const odd = { ...bill(at(2026, 12, 3)), total: 120 } as Order;
    expect(orderMoney(odd).other).toBe(1500);
  });

  it('works out the GST rate when an old bill did not record one', () => {
    const o = { ...bill(at(2026, 12, 3), { rate: 12 }), tax_rate: undefined } as unknown as Order;
    expect(orderMoney(o).rate).toBe(12);
  });
});

describe('the summary', () => {
  const day = at(2026, 12, 3);
  const orders = [
    bill(day, { items: [['Biryani', 1, 100]], tips: 5, method: 'cash', type: 'dine-in' }), // 100 + 5 GST + 5 tip = 110
    bill(day, { items: [['Tea', 2, 50]], discount: 10, method: 'upi', type: 'takeaway' }), // 90 + 4.5 = 94.50
    bill(day, { items: [['Biryani', 1, 100]], method: 'cash', type: 'delivery', payments: [{ method: 'cash', amount: 60 }, { method: 'upi', amount: 45 }] }), // 105
    bill(day, { items: [['Cake', 1, 200]], rate: 18, method: 'due', credit: true, type: 'dine-in' }), // 236
  ];

  it('does not count tips twice (the Include Tips switch used to add them to a total that already had them)', () => {
    const without = summarize(orders, { includeTips: false });
    const withTips = summarize(orders, { includeTips: true });
    expect(withTips.collected).toBe(545.5);
    expect(withTips.grandTotal).toBe(545.5);
    expect(without.grandTotal).toBe(540.5);
    expect(without.tips).toBe(5);
    expect(without.collected).toBe(545.5);
  });

  it('shows the real taxable value and GST, not the grand total and 0%', () => {
    const s = summarize(orders, { includeTips: true });
    expect(s.taxable).toBe(490); // 100 + 90 + 100 + 200
    expect(s.tax).toBe(50.5); // 5 + 4.5 + 5 + 36
    expect(s.cgst + s.sgst).toBeCloseTo(s.tax, 10);
    expect(toPaise(s.taxable) + toPaise(s.tax) + toPaise(s.extras) + toPaise(s.tips) + toPaise(s.other)).toBe(toPaise(s.collected));
  });

  it('groups GST by rate', () => {
    const s = summarize(orders, { includeTips: true });
    expect(s.byRate).toEqual([
      { rate: 5, taxable: 290, cgst: 7.25, sgst: 7.25, tax: 14.5 },
      { rate: 18, taxable: 200, cgst: 18, sgst: 18, tax: 36 },
    ]);
  });

  it('adds payment methods up to the amount collected, with split bills counted by their parts', () => {
    const s = summarize(orders, { includeTips: true });
    const by = Object.fromEntries(s.byPayment.map((p) => [p.method, p.amount]));
    expect(by).toEqual({ cash: 170, upi: 139.5, due: 236 }); // cash 110 + 60, upi 94.5 + 45
    expect(s.byPayment.reduce((t, p) => t + toPaise(p.amount), 0)).toBe(toPaise(s.collected));
    expect(s.byPayment.map((p) => p.method)).toEqual(['cash', 'upi', 'due']);
  });

  it('adds channels up to the total', () => {
    const s = summarize(orders, { includeTips: true });
    const by = Object.fromEntries(s.byChannel.map((c) => [c.key, [c.count, c.amount]]));
    expect(by['dine-in']).toEqual([2, 346]);
    expect(by['takeaway']).toEqual([1, 94.5]);
    expect(by['delivery']).toEqual([1, 105]);
    expect(s.byChannel.reduce((t, c) => t + toPaise(c.amount), 0)).toBe(toPaise(s.grandTotal));
    expect(s.byChannel.reduce((t, c) => t + c.count, 0)).toBe(s.count);
  });

  it('keeps an unknown order type in the totals', () => {
    const s = summarize([bill(day, { type: 'aggregator' })], { includeTips: true });
    expect(s.byChannel.find((c) => c.key === 'aggregator')?.amount).toBe(105);
    expect(s.byChannel.reduce((t, c) => t + toPaise(c.amount), 0)).toBe(toPaise(s.grandTotal));
  });

  it('ranks top items by quantity and counts each item once', () => {
    const s = summarize(orders, { includeTips: true });
    expect(s.topItems[0]).toEqual({ name: 'Biryani', variant: '2 Persons', qty: 2 });
    expect(s.topItems.find((i) => i.name === 'Tea')?.qty).toBe(2);
  });

  it('gives a real average and survives an empty period', () => {
    expect(summarize(orders, { includeTips: false }).average).toBe(135.13); // 540.5 / 4, to the paisa
    const empty = summarize([], { includeTips: false });
    expect(empty).toMatchObject({ count: 0, grandTotal: 0, average: 0, taxable: 0 });
    expect(empty.byPayment).toEqual([]);
  });

  it('puts a split bill with leftover money on the main method so the parts still add up', () => {
    const o = { ...bill(day, { method: 'cash', payments: [{ method: 'upi', amount: 40 }] }) } as Order; // total 105, only 40 listed
    expect(paymentParts(o).reduce((t, p) => t + p.amount, 0)).toBe(10500);
  });
});

describe('the chart', () => {
  const orders = [
    bill(at(2026, 12, 3, 9), { tips: 0 }), // 105
    bill(at(2026, 12, 3, 9, 30), { tips: 5 }), // 110
    bill(at(2026, 12, 3, 20)), // 105
    bill(at(2026, 12, 1, 12)), // 105
    bill(at(2026, 11, 20, 12)), // 105
  ];
  const sum = (rows: { amount: number }[]) => rows.reduce((t, r) => t + toPaise(r.amount), 0);

  it('hours of one day add up to that day, with or without tips', () => {
    const today = ordersIn(orders, rangeFor('Today', NOW));
    const withTips = chartSeries(today, rangeFor('Today', NOW), 'hour', true, NOW);
    expect(sum(withTips)).toBe(32000);
    expect(withTips.find((r) => r.label === '9AM')?.amount).toBe(215);
    expect(sum(chartSeries(today, rangeFor('Today', NOW), 'hour', false, NOW))).toBe(31500);
  });

  it('days of a period list every day, including empty ones, and add up', () => {
    const r = rangeFor('This Month', NOW);
    const rows = chartSeries(ordersIn(orders, r), r, 'day', true, NOW);
    expect(rows).toHaveLength(3); // 1, 2 and 3 Dec: today is the 3rd
    expect(rows.map((x) => x.amount)).toEqual([105, 0, 320]);
  });

  it('months span a year', () => {
    const r = rangeFor('All Time', NOW);
    const rows = chartSeries(ordersIn(orders, r), r, 'month', true, NOW);
    expect(rows.map((x) => x.amount)).toEqual([105, 425]); // Nov, Dec
  });

  it('picks hours, days or months to suit the period', () => {
    expect(defaultChartMode(rangeFor('Today', NOW), NOW)).toBe('hour');
    expect(defaultChartMode(rangeFor('This Week', NOW), NOW)).toBe('day');
    expect(defaultChartMode(rangeFor('Last Month', NOW), NOW)).toBe('day');
    expect(defaultChartMode(rangeFor('All Time', NOW), NOW)).toBe('month');
  });
});

describe('CSV export', () => {
  it('neutralises spreadsheet formulas in names and quotes every cell', () => {
    expect(csvCell('=HYPERLINK("http://evil","x")')).toBe(`"'=HYPERLINK(""http://evil"",""x"")"`);
    for (const lead of ['+', '-', '@']) expect(csvCell(`${lead}1+1`)).toBe(`"'${lead}1+1"`);
    expect(csvCell('Asha "Ace" Rao')).toBe('"Asha ""Ace"" Rao"');
    expect(csvCell(12.5)).toBe('"12.5"');
    expect(csvCell(null)).toBe('""');
  });

  it('writes one row per bill with the real GST columns and the tips switch applied', () => {
    const o = { ...bill(at(2026, 12, 3), { tips: 5, payments: [{ method: 'cash', amount: 60 }, { method: 'upi', amount: 50 }] }), customer_name: '=cmd|calc' } as Order;
    const lines = salesCsv([o], false).split('\r\n');
    expect(lines).toHaveLength(2);
    const header = lines[0].split('","');
    const row = lines[1].split('","');
    expect(row.length).toBe(header.length);
    expect(lines[1]).toContain(`'=cmd|calc`);
    const col = (name: string) => row[header.findIndex((h) => h.replace(/"/g, '') === name)].replace(/"/g, '');
    expect(col('Taxable Value')).toBe('100.00');
    expect(col('GST Total')).toBe('5.00');
    expect(col('Tips')).toBe('5.00');
    expect(col('Grand Total')).toBe('105.00'); // tips left out
    expect(col('Payment')).toBe('CASH 60.00 + UPI 50.00');
    expect(salesCsv([o], true).split('\r\n')[1]).toContain('"110.00"');
  });
});

describe('GSTR-1 draft', () => {
  const GSTIN = '36ABCDE1234F1Z5';
  const dec = rangeFor('This Month', NOW);
  const orders = [
    bill(at(2026, 12, 1), { items: [['A', 1, 100]], rate: 5 }),
    bill(at(2026, 12, 2), { items: [['B', 1, 200]], rate: 5, discount: 50 }),
    bill(at(2026, 12, 2), { items: [['C', 1, 300]], rate: 18 }),
    bill(at(2026, 11, 28), { items: [['Old', 1, 999]], rate: 5 }), // another month
  ];

  it('refuses without a valid GSTIN, with a clear reason', () => {
    for (const bad of ['', 'not a gstin', '36ABCDE1234F1Z', '99abcde1234f1z5x']) {
      const r = gstr1Draft(orders, dec, bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(/GSTIN/);
    }
  });

  it('refuses a period that is not inside one month', () => {
    for (const period of ['All Time', 'Last 7 Days'] as const) {
      const r = gstr1Draft(orders, rangeFor(period, NOW), GSTIN);
      expect(r.ok, period).toBe(false);
    }
    const mixed = gstr1Draft(orders, rangeFor('Custom Range', NOW, { from: '2026-11-25', to: '2026-12-02' }), GSTIN);
    expect(mixed.ok).toBe(false);
    if (!mixed.ok) expect(mixed.error).toMatch(/one month/);
  });

  it('adds B2CS up by GST rate for the month, on the discounted value, split into CGST and SGST', () => {
    const r = gstr1Draft(orders, dec, GSTIN);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.json.gstin).toBe(GSTIN);
    expect(r.json.fp).toBe('122026');
    expect(r.json.b2cs).toEqual([
      { sply_ty: 'INTRA', rt: 5, typ: 'OE', pos: '36', txval: 250, iamt: 0, camt: 6.25, samt: 6.25, csamt: 0 }, // 100 + (200 - 50)
      { sply_ty: 'INTRA', rt: 18, typ: 'OE', pos: '36', txval: 300, iamt: 0, camt: 27, samt: 27, csamt: 0 },
    ]);
  });

  it('works for last month and a custom month, and accepts a lower-case GSTIN', () => {
    const nov = gstr1Draft(orders, rangeFor('Last Month', NOW), GSTIN.toLowerCase());
    expect(nov.ok).toBe(true);
    if (nov.ok) {
      expect(nov.json.fp).toBe('112026');
      expect(nov.json.b2cs).toHaveLength(1);
      expect(nov.json.b2cs[0].txval).toBe(999);
    }
  });

  it('gives an empty table, not an error, for a month with no sales', () => {
    const r = gstr1Draft([], dec, GSTIN);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.json.b2cs).toEqual([]);
  });
});
