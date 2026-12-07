// The outlet's live alerts: expiring stock, low stock, low ingredients, waiting online orders and a cash
// drawer that closed short or over today. Nothing is stored; each alert clears when its cause is fixed.
// Shared by the Notifications page and the sidebar's count, so the two always agree. Pure: no Firebase.
import type { Batch, Order, Product, RawMaterial, ShiftLog } from '@/types';

export type AlertLevel = 'urgent' | 'attention' | 'info';
export type AlertKind = 'expired' | 'expiring' | 'product' | 'ingredient' | 'order' | 'cash';

export interface LiveAlert {
  id: string;
  level: AlertLevel;
  kind: AlertKind;
  title: string;
  detail: string;
  href: string;
}

export interface AlertInputs {
  products: Product[];
  rawMaterials: RawMaterial[];
  batches: Batch[];
  orders: Order[];
  shiftLogs: ShiftLog[];
  expiryWarnDays?: number | null;
  pendingAlertMinutes?: number | null;
}

const LEVEL_ORDER: Record<AlertLevel, number> = { urgent: 0, attention: 1, info: 2 };

export function liveAlerts(input: AlertInputs, now: Date = new Date()): LiveAlert[] {
  const out: LiveAlert[] = [];
  const today = now.toLocaleDateString('en-CA');
  const warnDays = input.expiryWarnDays ?? 7;
  const pendingMins = input.pendingAlertMinutes ?? 15;

  // Expiring or expired stock.
  input.batches.filter((b) => b.qty_remaining > 0 && b.expiry_date).forEach((b) => {
    const days = Math.round((new Date(b.expiry_date + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / 86400000);
    if (days < 0) out.push({ id: `exp-${b.id}`, level: 'urgent', kind: 'expired', title: `${b.product_name} has expired`, detail: `${b.qty_remaining} left in lot ${b.lot_no}. Write it off.`, href: '/expiry' });
    else if (days <= warnDays) out.push({ id: `soon-${b.id}`, level: 'attention', kind: 'expiring', title: `${b.product_name} expires in ${days} day${days === 1 ? '' : 's'}`, detail: `${b.qty_remaining} left, expiring ${b.expiry_date}.`, href: '/expiry' });
  });

  // Retail products low on stock.
  input.products.filter((p) => p.active && p.stock <= p.low_stock_at).forEach((p) => {
    out.push({
      id: `low-${p.id}`,
      level: p.stock <= 0 ? 'urgent' : 'attention',
      kind: 'product',
      title: p.stock <= 0 ? `${p.name} is out of stock` : `${p.name} is running low`,
      detail: `${p.stock} left (warning at ${p.low_stock_at}). Record a purchase to restock.`,
      href: '/products',
    });
  });

  // Ingredients below their minimum.
  input.rawMaterials.filter((r) => r.quantity <= r.min_threshold).forEach((r) => {
    out.push({
      id: `raw-${r.id}`,
      level: r.quantity <= 0 ? 'urgent' : 'attention',
      kind: 'ingredient',
      title: `${r.name} is low`,
      detail: `${r.quantity} ${r.unit} left, minimum is ${r.min_threshold} ${r.unit}.`,
      href: '/raw-materials',
    });
  });

  // Platform and online orders waiting to be marked served.
  input.orders.filter((o) => !o.is_deleted && (o.source === 'online' || o.source === 'aggregator') && o.status === 'pending').forEach((o) => {
    const mins = Math.floor((now.getTime() - new Date(o.created_at).getTime()) / 60000);
    out.push({
      id: `ord-${o.id}`,
      level: mins >= pendingMins ? 'urgent' : 'info',
      kind: 'order',
      title: `${o.source === 'aggregator' ? o.platform : 'Online'} order ${o.order_number} is waiting`,
      detail: `${o.customer_name || 'Customer'} · ₹${o.total} · ${mins} min ago`,
      href: '/ongoing-orders',
    });
  });

  // Cash drawer closed short or over today.
  input.shiftLogs.filter((s) => s.date === today && s.difference && s.difference !== 0).forEach((s) => {
    out.push({
      id: `shift-${s.id}`,
      level: 'attention',
      kind: 'cash',
      title: `Cash drawer ${s.difference! > 0 ? 'over' : 'short'} by ₹${Math.abs(s.difference!)}`,
      detail: `Closed today. Expected ₹${s.closing}, counted ₹${s.actual_cash ?? 0}.`,
      href: '/z-report',
    });
  });

  return out.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
}
