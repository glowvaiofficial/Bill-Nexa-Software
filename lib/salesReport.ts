// Sales report maths, in one place so the screen, the CSV, the printed tax summary and the GSTR-1 draft all agree.
// Pure functions over saved orders; all money is added in whole paise so totals never carry floating point noise.
//
// What a saved order holds (see lib/bill.ts):  total = (items - discount) + GST + extra charges + tips.
// So the "taxable value" is items minus discount, and the GST the order recorded is reported as it was charged.
import { toPaise } from '@/lib/bill';
import type { Order } from '@/types';

export const PERIODS = ['Today', 'Yesterday', 'This Week', 'Last 7 Days', 'This Month', 'Last Month', 'All Time', 'Custom Range'] as const;
export type PeriodKey = (typeof PERIODS)[number];

// A span of time, in milliseconds. `to` is inclusive.
export interface Range {
  from: number;
  to: number;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();

// Parses "2026-12-03" from a date input as that day in local time (not UTC).
function parseLocalDate(value: string | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

// The span a period name stands for. "This Week" runs from Monday. "Custom Range" needs both dates; without them it is
// just today. Every period is a real span, so the screen can always say exactly what it is showing.
export function rangeFor(period: PeriodKey, now: Date, custom?: { from?: string; to?: string }): Range {
  const day = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  switch (period) {
    case 'Yesterday':
      return { from: startOfDay(day(-1)), to: endOfDay(day(-1)) };
    case 'This Week': {
      const sinceMonday = (now.getDay() + 6) % 7;
      return { from: startOfDay(day(-sinceMonday)), to: endOfDay(now) };
    }
    case 'Last 7 Days':
      return { from: startOfDay(day(-6)), to: endOfDay(now) };
    case 'This Month':
      return { from: new Date(now.getFullYear(), now.getMonth(), 1).getTime(), to: endOfDay(now) };
    case 'Last Month': {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return { from: first.getTime(), to: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime() };
    }
    case 'All Time':
      return { from: 0, to: Number.MAX_SAFE_INTEGER };
    case 'Custom Range': {
      const a = parseLocalDate(custom?.from);
      const b = parseLocalDate(custom?.to);
      if (a && b) {
        const [lo, hi] = a.getTime() <= b.getTime() ? [a, b] : [b, a];
        return { from: startOfDay(lo), to: endOfDay(hi) };
      }
      return { from: startOfDay(now), to: endOfDay(now) };
    }
    case 'Today':
    default:
      return { from: startOfDay(now), to: endOfDay(now) };
  }
}

const dateText = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// "3 Dec 2026, 12:00 am to 3 Dec 2026, 11:59 pm", or "All time".
export function rangeLabel(range: Range): string {
  if (range.from <= 0) return 'All time';
  const time = (ms: number) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  return `${dateText(range.from)}, ${time(range.from)} to ${dateText(range.to)}, ${time(range.to)}`;
}

export function ordersIn(orders: Order[], range: Range): Order[] {
  return orders.filter((o) => {
    if (o.is_deleted) return false;
    const t = new Date(o.created_at).getTime();
    return Number.isFinite(t) && t >= range.from && t <= range.to;
  });
}

// ---------------------------------------------------------------------------------------------------------------------

export interface OrderMoney {
  subtotal: number; // items at their price, in paise
  discount: number;
  taxable: number;
  tax: number;
  cgst: number;
  sgst: number;
  extras: number;
  tips: number;
  total: number;
  other: number; // whatever is left so the parts always add up to the total (old or edited bills)
  rate: number; // GST % charged on this bill
}

// One order's money, broken into its parts, in paise.
export function orderMoney(o: Order): OrderMoney {
  const subtotal = (o.items || []).reduce((s, i) => s + toPaise(i.price) * (Number(i.qty) || 0), 0);
  const discount = Math.min(subtotal, Math.max(0, toPaise(o.discount ?? 0)));
  const taxable = subtotal - discount;
  const tax = Math.max(0, toPaise(o.tax ?? 0));
  const hasSplit = Number.isFinite(Number(o.cgst)) && Number.isFinite(Number(o.sgst)) && (Number(o.cgst) > 0 || Number(o.sgst) > 0);
  const cgst = hasSplit ? toPaise(o.cgst) : Math.ceil(tax / 2);
  const sgst = hasSplit ? toPaise(o.sgst) : tax - Math.ceil(tax / 2);
  const extras = Math.max(0, toPaise(o.extra_charges ?? 0));
  const tips = Math.max(0, toPaise(o.tips ?? 0));
  const total = toPaise(o.total);
  const other = total - (taxable + tax + extras + tips);
  const rate = Number.isFinite(Number(o.tax_rate)) && Number(o.tax_rate) > 0
    ? Number(o.tax_rate)
    : tax > 0 && taxable > 0 ? Math.round((tax / taxable) * 10000) / 100 : 0;
  return { subtotal, discount, taxable, tax, cgst, sgst, extras, tips, total, other, rate };
}

export interface RateRow {
  rate: number;
  taxable: number;
  cgst: number;
  sgst: number;
  tax: number;
}

export interface Summary {
  count: number;
  subtotal: number;
  discount: number;
  taxable: number;
  tax: number;
  cgst: number;
  sgst: number;
  extras: number;
  tips: number;
  other: number;
  collected: number; // everything billed, tips included
  grandTotal: number; // collected, with or without tips as chosen
  average: number;
  byChannel: { key: string; count: number; amount: number }[];
  byPayment: { method: string; amount: number }[];
  byRate: RateRow[];
  topItems: { name: string; variant: string; qty: number }[];
}

const p2r = (paise: number) => paise / 100;

export const CHANNELS = [
  { key: 'dine-in', label: 'Table' },
  { key: 'takeaway', label: 'Pick Up' },
  { key: 'delivery', label: 'Delivery' },
] as const;

// How a bill was paid, in paise per method. A split bill uses its parts; anything left over goes to the main method so
// the methods always add up to the bill.
export function paymentParts(o: Order): { method: string; amount: number }[] {
  const total = toPaise(o.total);
  const parts = (o.payments || []).filter((p) => Number(p.amount) > 0).map((p) => ({ method: String(p.method), amount: toPaise(p.amount) }));
  if (parts.length === 0) return [{ method: String(o.payment_method || 'cash'), amount: total }];
  const left = total - parts.reduce((s, p) => s + p.amount, 0);
  if (left !== 0) parts.push({ method: String(o.payment_method || 'cash'), amount: left });
  return parts;
}

export function summarize(orders: Order[], opts: { includeTips: boolean }): Summary {
  const s = { subtotal: 0, discount: 0, taxable: 0, tax: 0, cgst: 0, sgst: 0, extras: 0, tips: 0, other: 0, collected: 0 };
  const byChannel = new Map<string, { count: number; amount: number }>();
  const byPayment = new Map<string, number>();
  const byRate = new Map<number, RateRow>();
  const items = new Map<string, { name: string; variant: string; qty: number }>();

  for (const o of orders) {
    const m = orderMoney(o);
    s.subtotal += m.subtotal; s.discount += m.discount; s.taxable += m.taxable; s.tax += m.tax; s.cgst += m.cgst; s.sgst += m.sgst;
    s.extras += m.extras; s.tips += m.tips; s.other += m.other; s.collected += m.total;

    const channel = String(o.type || 'other');
    const c = byChannel.get(channel) || { count: 0, amount: 0 };
    c.count += 1; c.amount += m.total - (opts.includeTips ? 0 : m.tips);
    byChannel.set(channel, c);

    for (const part of paymentParts(o)) byPayment.set(part.method, (byPayment.get(part.method) || 0) + part.amount);

    const r = byRate.get(m.rate) || { rate: m.rate, taxable: 0, cgst: 0, sgst: 0, tax: 0 };
    r.taxable += m.taxable; r.cgst += m.cgst; r.sgst += m.sgst; r.tax += m.tax;
    byRate.set(m.rate, r);

    for (const it of o.items || []) {
      const variant = it.variant === 'half' ? '1 Person' : '2 Persons';
      const key = `${it.item_name}|${variant}`;
      const row = items.get(key) || { name: it.item_name, variant, qty: 0 };
      row.qty += Number(it.qty) || 0;
      items.set(key, row);
    }
  }

  const grand = s.collected - (opts.includeTips ? 0 : s.tips);
  const known = CHANNELS.map((ch) => ({ key: ch.key as string, ...(byChannel.get(ch.key) || { count: 0, amount: 0 }) }));
  // Any other order type still counts, so the channel rows always add up to the total.
  const extraChannels = [...byChannel.entries()].filter(([k]) => !CHANNELS.some((ch) => ch.key === k)).map(([key, v]) => ({ key, ...v }));
  const paymentOrder = ['cash', 'upi', 'card', 'due'];
  const payments = [...byPayment.entries()].sort((a, b) => (paymentOrder.indexOf(a[0]) + 1 || 99) - (paymentOrder.indexOf(b[0]) + 1 || 99));

  return {
    count: orders.length,
    subtotal: p2r(s.subtotal), discount: p2r(s.discount), taxable: p2r(s.taxable), tax: p2r(s.tax), cgst: p2r(s.cgst), sgst: p2r(s.sgst),
    extras: p2r(s.extras), tips: p2r(s.tips), other: p2r(s.other), collected: p2r(s.collected), grandTotal: p2r(grand),
    average: orders.length ? p2r(Math.round(grand / orders.length)) : 0,
    byChannel: [...known, ...extraChannels].map((c) => ({ key: c.key, count: c.count, amount: p2r(c.amount) })),
    byPayment: payments.map(([method, amount]) => ({ method, amount: p2r(amount) })),
    byRate: [...byRate.values()].sort((a, b) => a.rate - b.rate).map((r) => ({ rate: r.rate, taxable: p2r(r.taxable), cgst: p2r(r.cgst), sgst: p2r(r.sgst), tax: p2r(r.tax) })),
    topItems: [...items.values()].sort((a, b) => b.qty - a.qty),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The chart: the selected period split into hours, days or months.

export type ChartMode = 'hour' | 'day' | 'month';

export function chartSeries(orders: Order[], range: Range, mode: ChartMode, includeTips: boolean, now: Date): { label: string; amount: number }[] {
  const amountOf = (o: Order) => {
    const m = orderMoney(o);
    return m.total - (includeTips ? 0 : m.tips);
  };
  const sum = (list: Order[]) => p2r(list.reduce((s, o) => s + amountOf(o), 0));

  if (mode === 'hour') {
    const hours = orders.map((o) => new Date(o.created_at).getHours());
    const lo = hours.length ? Math.min(8, ...hours) : 8;
    const hi = hours.length ? Math.max(22, ...hours) : 22;
    return Array.from({ length: hi - lo + 1 }, (_, i) => {
      const h = lo + i;
      const label = `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'AM' : 'PM'}`;
      return { label, amount: sum(orders.filter((o) => new Date(o.created_at).getHours() === h)) };
    });
  }

  // For an open-ended period, start at the first bill (or today if there are none), and never run past today.
  const first = orders.length ? Math.min(...orders.map((o) => new Date(o.created_at).getTime())) : now.getTime();
  const from = new Date(range.from > 0 ? range.from : first);
  const to = new Date(Math.min(range.to, now.getTime()));

  if (mode === 'day') {
    const days: { label: string; start: number; end: number }[] = [];
    for (let d = new Date(from.getFullYear(), from.getMonth(), from.getDate()); d.getTime() <= to.getTime() && days.length < 120; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      days.push({ label: `${d.getDate()} ${d.toLocaleDateString('en-IN', { month: 'short' })}`, start: startOfDay(d), end: endOfDay(d) });
    }
    return days.map((d) => ({ label: d.label, amount: sum(orders.filter((o) => { const t = new Date(o.created_at).getTime(); return t >= d.start && t <= d.end; })) }));
  }

  const months: { label: string; y: number; m: number }[] = [];
  for (let d = new Date(from.getFullYear(), from.getMonth(), 1); d.getTime() <= to.getTime() && months.length < 60; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    months.push({ label: `${d.toLocaleDateString('en-IN', { month: 'short' })} ${String(d.getFullYear()).slice(2)}`, y: d.getFullYear(), m: d.getMonth() });
  }
  return months.map((x) => ({ label: x.label, amount: sum(orders.filter((o) => { const d = new Date(o.created_at); return d.getFullYear() === x.y && d.getMonth() === x.m; })) }));
}

// The bucket size that suits a period: hours for one day, days for up to about three months, months beyond that.
export function defaultChartMode(range: Range, now: Date): ChartMode {
  const from = range.from > 0 ? range.from : now.getTime() - 365 * 86400_000;
  const days = (Math.min(range.to, now.getTime()) - from) / 86400_000;
  if (days <= 1.01) return 'hour';
  return days <= 93 ? 'day' : 'month';
}

// ---------------------------------------------------------------------------------------------------------------------
// CSV

// A spreadsheet runs a cell that starts with = + - @ as a formula, so a customer named "=HYPERLINK(...)" could act on the
// person who opens the export. Such text gets a leading apostrophe, and every cell is quoted.
export function csvCell(value: unknown): string {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function csvLine(cells: unknown[]): string {
  return cells.map(csvCell).join(',');
}

const money = (paise: number) => (paise / 100).toFixed(2);

export function salesCsv(orders: Order[], includeTips: boolean): string {
  const headers = ['Order#', 'Invoice', 'Date', 'Time', 'Type', 'Customer', 'Items', 'Items Total', 'Discount', 'Taxable Value', 'GST %', 'CGST', 'SGST', 'GST Total', 'Extra Charges', 'Tips', 'Grand Total', 'Payment', 'Credit'];
  const rows = orders.map((o) => {
    const m = orderMoney(o);
    const d = new Date(o.created_at);
    const paid = paymentParts(o).map((p) => (paymentParts(o).length > 1 ? `${p.method.toUpperCase()} ${money(p.amount)}` : p.method.toUpperCase())).join(' + ');
    return csvLine([
      o.order_number, o.invoice_no || '', d.toLocaleDateString('en-IN'), d.toLocaleTimeString('en-IN'), String(o.type || '').toUpperCase(),
      o.customer_name || 'Walk-in Guest', (o.items || []).map((it) => `${it.qty}x ${it.item_name}`).join('; '),
      money(m.subtotal), money(m.discount), money(m.taxable), m.rate, money(m.cgst), money(m.sgst), money(m.tax), money(m.extras),
      money(m.tips), money(m.total - (includeTips ? 0 : m.tips)), paid, o.payment_method === 'due' || o.is_credit ? 'Yes' : 'No',
    ]);
  });
  return [csvLine(headers), ...rows].join('\r\n');
}

// ---------------------------------------------------------------------------------------------------------------------
// GSTR-1 draft

const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export type Gstr1Result = { ok: true; json: { gstin: string; fp: string; b2cs: Record<string, unknown>[] } } | { ok: false; error: string };

// The B2CS table (sales to customers without a GSTIN), added up by GST rate for one month, in the layout the GST offline
// tool imports. It is a DRAFT of that one table for your accountant to check. It does not net off refunds (those are
// filed as credit notes) and it is not a whole return.
export function gstr1Draft(orders: Order[], range: Range, gstin: string): Gstr1Result {
  const id = (gstin || '').trim().toUpperCase();
  if (!GSTIN.test(id)) return { ok: false, error: 'Add a valid 15-character GSTIN in Settings first.' };
  const from = new Date(range.from);
  const to = new Date(Math.min(range.to, Date.now()));
  if (range.from <= 0 || from.getFullYear() !== to.getFullYear() || from.getMonth() !== to.getMonth()) {
    return { ok: false, error: 'GSTR-1 is filed one month at a time. Choose This Month, Last Month, or a custom range inside a single month.' };
  }
  const groups = new Map<number, { taxable: number; cgst: number; sgst: number }>();
  for (const o of ordersIn(orders, range)) {
    const m = orderMoney(o);
    if (m.taxable <= 0 && m.tax <= 0) continue;
    const g = groups.get(m.rate) || { taxable: 0, cgst: 0, sgst: 0 };
    g.taxable += m.taxable; g.cgst += m.cgst; g.sgst += m.sgst;
    groups.set(m.rate, g);
  }
  const b2cs = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([rate, g]) => ({
    sply_ty: 'INTRA',
    rt: rate,
    typ: 'OE',
    pos: id.slice(0, 2),
    txval: p2r(g.taxable),
    iamt: 0,
    camt: p2r(g.cgst),
    samt: p2r(g.sgst),
    csamt: 0,
  }));
  return { ok: true, json: { gstin: id, fp: `${String(from.getMonth() + 1).padStart(2, '0')}${from.getFullYear()}`, b2cs } };
}
