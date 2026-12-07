// Daily exception checks. Pure functions over one day's records, so they can be tested and run in the browser when the
// owner opens Theft Control. Each check needs enough data before it speaks, so a small day does not raise false alarms.

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface ExOrder {
  staff: string;
  total: number;
  payment: string;
  at: string;
}
export interface ExVoid {
  staff: string;
  amount: number;
  at: string;
}
export interface ExDiscount {
  staff: string;
  amount: number;
  at: string;
}
export interface ExRefund {
  customer: string;
  amount: number;
  at: string;
}

export interface ExDay {
  orders: ExOrder[];
  voids: ExVoid[];
  discounts: ExDiscount[];
  refunds?: ExRefund[];
  // Cash share of sales over the previous 7 days, 0 to 1. Null when there is no history yet.
  historicalCashRatio: number | null;
}

export interface Exception {
  type: 'high_void_rate' | 'low_avg_bill' | 'suspicious_discount_timing' | 'cash_sales_drop' | 'repeat_refund';
  severity: Severity;
  staff: string | null;
  message: string;
  amount: number | null;
}

// Hour of day in India (0-23), so "2 PM to 4 PM" means the outlet's clock.
export function istHour(iso: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).formatToParts(new Date(iso));
  return Number(parts.find((p) => p.type === 'hour')?.value) % 24;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export function staffPerformance(day: ExDay) {
  const names = new Set<string>([...day.orders.map((o) => o.staff), ...day.voids.map((v) => v.staff), ...day.discounts.map((d) => d.staff)]);
  return Array.from(names).sort().map((staff) => {
    const orders = day.orders.filter((o) => o.staff === staff);
    const voids = day.voids.filter((v) => v.staff === staff);
    const discounts = day.discounts.filter((d) => d.staff === staff);
    return {
      staff,
      orders: orders.length,
      voids: voids.length,
      discounts: discounts.reduce((s, d) => s + d.amount, 0),
      discountCount: discounts.length,
      cash: orders.filter((o) => o.payment === 'cash').reduce((s, o) => s + o.total, 0),
    };
  });
}

export function runExceptionChecks(day: ExDay): Exception[] {
  const out: Exception[] = [];
  const perf = staffPerformance(day);

  // 1. Void rate: a cashier who voids more than 5% of their bills (needs at least 2 voids, so one slip is not a pattern).
  for (const p of perf) {
    const total = p.orders + p.voids;
    if (p.voids < 2 || total === 0) continue;
    const rate = p.voids / total;
    if (rate > 0.05) {
      const amount = day.voids.filter((v) => v.staff === p.staff).reduce((s, v) => s + v.amount, 0);
      out.push({
        type: 'high_void_rate', severity: 'high', staff: p.staff, amount,
        message: `${p.staff} voided ${pct(rate)} of bills today (${p.voids} of ${total}).`,
      });
    }
  }

  // 2. Low average bill: one cashier's average is 30% below the rest of the team (buddy billing).
  const billed = perf.filter((p) => p.orders >= 3).map((p) => p.staff);
  const avgOf = (staff: string) => {
    const o = day.orders.filter((x) => x.staff === staff);
    return o.reduce((s, x) => s + x.total, 0) / o.length;
  };
  if (billed.length >= 2) {
    for (const name of billed) {
      const mine = avgOf(name);
      const others = billed.filter((b) => b !== name).map((b) => avgOf(b));
      const othersAvg = others.reduce((s, v) => s + v, 0) / others.length;
      if (othersAvg > 0 && mine < othersAvg * 0.7) {
        out.push({
          type: 'low_avg_bill', severity: 'medium', staff: name, amount: null,
          message: `${name}'s average bill ${rupees(mine)} is ${pct(1 - mine / othersAvg)} lower than the rest of the team (${rupees(othersAvg)}). Possible buddy billing.`,
        });
      }
    }
  }

  // 3. Discounts bunched between 2 PM and 4 PM: 80% or more of today's discounts, when there are at least 3 of them.
  if (day.discounts.length >= 3) {
    const inWindow = day.discounts.filter((d) => {
      const h = istHour(d.at);
      return h >= 14 && h < 16;
    }).length;
    if (inWindow / day.discounts.length >= 0.8) {
      out.push({
        type: 'suspicious_discount_timing', severity: 'medium', staff: null, amount: day.discounts.reduce((s, d) => s + d.amount, 0),
        message: `${pct(inWindow / day.discounts.length)} of today's discounts were given between 2 PM and 4 PM.`,
      });
    }
  }

  // 4. Cash share of sales dropped by 30% against the usual ratio (possible skimming). Needs history and some sales.
  const total = day.orders.reduce((s, o) => s + o.total, 0);
  if (day.historicalCashRatio !== null && day.historicalCashRatio > 0 && total > 0) {
    const cash = day.orders.filter((o) => o.payment === 'cash').reduce((s, o) => s + o.total, 0);
    const ratio = cash / total;
    if (ratio < day.historicalCashRatio * 0.7) {
      out.push({
        type: 'cash_sales_drop', severity: 'high', staff: null, amount: null,
        message: `Cash sales are ${pct(ratio)} of today's sales, against ${pct(day.historicalCashRatio)} usually. Possible cash skimming.`,
      });
    }
  }

  // 5. The same customer refunded three or more times in the period, for ₹1,000 or more: critical.
  const byCustomer = new Map<string, ExRefund[]>();
  for (const r of day.refunds ?? []) byCustomer.set(r.customer, [...(byCustomer.get(r.customer) ?? []), r]);
  for (const [customer, list] of byCustomer) {
    const sum = list.reduce((s, r) => s + r.amount, 0);
    if (list.length >= 3 && sum >= 1000) {
      out.push({
        type: 'repeat_refund', severity: 'critical', staff: null, amount: sum,
        message: `${customer} received ${list.length} refunds totalling ${rupees(sum)}.`,
      });
    }
  }

  return out;
}
