// Server-side checks on a bill sent from the POS. The browser works out the total, but the server never takes its word:
// it re-adds the items with the outlet's own GST rate and refuses a total that does not match, so a changed request
// cannot lower a bill or slip a discount past the discount limit. Pure functions, used by app/api/pos/order.
import { computeBill, subtotalOf, toPaise, type Bill } from '@/lib/bill';

export interface BillLine {
  menu_item_id: string;
  qty: number;
  price: number;
  variant?: string;
}

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string };

export function readLines(items: unknown): Checked<BillLine[]> {
  if (!Array.isArray(items) || items.length > 300) return { ok: false, error: 'Check the bill items.' };
  const lines: BillLine[] = [];
  for (const raw of items) {
    const it = raw as Record<string, unknown> | null;
    const qty = Number(it?.qty);
    const price = Number(it?.price);
    const id = it?.menu_item_id;
    if (typeof id !== 'string' || !id || id.length > 140) return { ok: false, error: 'Check the bill items.' };
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) return { ok: false, error: 'Check the item quantities.' };
    if (!Number.isFinite(price) || price < 0 || price > 1_000_000) return { ok: false, error: 'Check the item prices.' };
    lines.push({ menu_item_id: id, qty, price, variant: typeof it?.variant === 'string' ? it.variant : undefined });
  }
  return { ok: true, value: lines };
}

// The bill the server works out from the items. The total the browser sent must match it to the paisa.
export function checkTotals(
  lines: BillLine[],
  order: { discount?: unknown; extra_charges?: unknown; tips?: unknown; total?: unknown },
  taxPercent: number,
): Checked<Bill> {
  const bill = computeBill({
    subtotal: subtotalOf(lines),
    discount: Number(order.discount) || 0,
    taxPercent,
    extraCharges: Number(order.extra_charges) || 0,
    tips: Number(order.tips) || 0,
  });
  // A discount larger than the bill, or a negative charge, is not something the POS sends: refuse it as it is.
  if (toPaise(order.discount) !== toPaise(bill.discount) || toPaise(order.extra_charges ?? 0) !== toPaise(bill.extraCharges) || toPaise(order.tips ?? 0) !== toPaise(bill.tips)) {
    return { ok: false, error: 'Check the discount, extra charges and tip.' };
  }
  if (toPaise(order.total) !== toPaise(bill.total)) {
    return { ok: false, error: 'The bill total does not match its items. Refresh the page and try again.' };
  }
  return { ok: true, value: bill };
}

export interface CatalogEntry {
  price: number;
  half_price?: number | null;
}

// For staff sessions: every line must be at the menu's current price. `catalog` holds the outlet's menu items and
// products by the id a bill line uses ("prod-<id>" for retail products). Items typed in at the till ("temp-...") are
// the cashier's own price and are not in the catalog.
export function checkPrices(lines: BillLine[], catalog: Map<string, CatalogEntry>): string | null {
  for (const l of lines) {
    if (l.menu_item_id.startsWith('temp-')) continue;
    const entry = catalog.get(l.menu_item_id);
    if (!entry) return 'An item on this bill is no longer on the menu. Refresh the page and try again.';
    const expected = l.variant === 'half' && entry.half_price != null ? entry.half_price : entry.price;
    if (toPaise(expected) !== toPaise(l.price)) return 'A menu price has changed. Refresh the page and try again.';
  }
  return null;
}
