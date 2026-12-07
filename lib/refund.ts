// What a customer gets back when items from a bill are returned. Used by the Returns screen (to show the amount) and by
// the server (app/api/returns), so both always agree.
//
// A refund is what the customer actually PAID for those items, not their list price: the share of the bill's discount
// comes off and the share of its GST goes back. Extra charges and tips are not refunded by returning items.
// Before this, a bill that had a 50% discount refunded the full list price, twice what was paid.
import { toPaise } from '@/lib/bill';

export interface RefundOrder {
  items: { price: number; qty: number }[];
  discount?: number;
  tax?: number;
}

export interface RefundPick {
  index: number; // position of the line in the bill's items
  qty: number;
}

export interface RefundLine {
  index: number;
  qty: number;
  amount: number; // rupees
}

export interface RefundResult {
  lines: RefundLine[];
  total: number; // rupees, always the sum of the lines
  maxRefundable: number; // the most the items on this bill can ever refund, in rupees
}

function paidForItemsPaise(order: RefundOrder): { itemsPaise: number; paidPaise: number } {
  const itemsPaise = order.items.reduce((s, i) => s + toPaise(i.price) * (Number(i.qty) || 0), 0);
  const discount = Math.min(itemsPaise, Math.max(0, toPaise(order.discount ?? 0)));
  const tax = Math.max(0, toPaise(order.tax ?? 0));
  return { itemsPaise, paidPaise: itemsPaise - discount + tax };
}

export function maxRefundable(order: RefundOrder): number {
  return paidForItemsPaise(order).paidPaise / 100;
}

export function refundFor(order: RefundOrder, picks: RefundPick[]): RefundResult {
  const { itemsPaise, paidPaise } = paidForItemsPaise(order);
  const valid = picks.filter((p) => order.items[p.index] && Number.isInteger(p.qty) && p.qty > 0);
  if (itemsPaise <= 0) return { lines: valid.map((p) => ({ index: p.index, qty: p.qty, amount: 0 })), total: 0, maxRefundable: 0 };

  const subs = valid.map((p) => toPaise(order.items[p.index].price) * p.qty);
  const totalSub = subs.reduce((s, x) => s + x, 0);
  const totalPaise = Math.round((totalSub / itemsPaise) * paidPaise);

  // Each line gets its share; the last line takes the rounding remainder so the lines always add up to the total.
  let given = 0;
  const lines = valid.map((p, i) => {
    const amount = i === valid.length - 1 ? totalPaise - given : Math.round((subs[i] / itemsPaise) * paidPaise);
    given += amount;
    return { index: p.index, qty: p.qty, amount: amount / 100 };
  });
  return { lines, total: totalPaise / 100, maxRefundable: paidPaise / 100 };
}
