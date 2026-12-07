import { describe, it, expect } from 'vitest';
import { liveAlerts } from '@/lib/liveAlerts';
import type { Batch, Order, Product, RawMaterial, ShiftLog } from '@/types';

const now = new Date('2026-10-26T14:30:00');
const empty = { products: [] as Product[], rawMaterials: [] as RawMaterial[], batches: [] as Batch[], orders: [] as Order[], shiftLogs: [] as ShiftLog[] };

describe('live alerts', () => {
  it('has nothing to say about an outlet with nothing wrong', () => {
    expect(liveAlerts(empty, now)).toEqual([]);
  });

  it('flags expired stock as urgent and stock expiring within the warning days as attention', () => {
    const batches = [
      { id: 'b1', product_name: 'Curd', lot_no: 'L1', qty_remaining: 4, expiry_date: '2026-10-25' },
      { id: 'b2', product_name: 'Paneer', lot_no: 'L2', qty_remaining: 3, expiry_date: '2026-10-28' },
      { id: 'b3', product_name: 'Ghee', lot_no: 'L3', qty_remaining: 9, expiry_date: '2027-03-01' },
      { id: 'b4', product_name: 'Milk', lot_no: 'L4', qty_remaining: 0, expiry_date: '2026-10-20' },
    ] as Batch[];
    const alerts = liveAlerts({ ...empty, batches }, now);
    expect(alerts.map((a) => [a.kind, a.level, a.title])).toEqual([
      ['expired', 'urgent', 'Curd has expired'],
      ['expiring', 'attention', 'Paneer expires in 2 days'],
    ]);
  });

  it('uses the outlet’s own expiry warning days', () => {
    const batches = [{ id: 'b2', product_name: 'Paneer', lot_no: 'L2', qty_remaining: 3, expiry_date: '2026-10-28' }] as Batch[];
    expect(liveAlerts({ ...empty, batches, expiryWarnDays: 1 }, now)).toEqual([]);
  });

  it('flags low products and ingredients, urgent once they run out', () => {
    const products = [
      { id: 'p1', name: 'Water 1 L', stock: 0, low_stock_at: 10, active: true },
      { id: 'p2', name: 'Chips', stock: 6, low_stock_at: 10, active: true },
      { id: 'p3', name: 'Cola', stock: 50, low_stock_at: 10, active: true },
      { id: 'p4', name: 'Old stock', stock: 0, low_stock_at: 10, active: false },
    ] as Product[];
    const rawMaterials = [{ id: 'r1', name: 'Chicken', unit: 'kg', quantity: 18, min_threshold: 25 }] as RawMaterial[];
    const alerts = liveAlerts({ ...empty, products, rawMaterials }, now);
    expect(alerts.map((a) => a.title)).toEqual(['Water 1 L is out of stock', 'Chips is running low', 'Chicken is low']);
  });

  it('turns a waiting online or platform order urgent after the outlet’s alert minutes', () => {
    const orders = [
      { id: 'o1', source: 'aggregator', platform: 'Zomato', status: 'pending', order_number: '#ZO-1', total: 420, created_at: '2026-10-26T14:10:00', customer_name: 'Anil' },
      { id: 'o2', source: 'online', status: 'pending', order_number: '#9001', total: 300, created_at: '2026-10-26T14:25:00' },
      { id: 'o3', source: 'online', status: 'completed', order_number: '#9002', total: 300, created_at: '2026-10-26T14:00:00' },
      { id: 'o4', source: 'pos', status: 'pending', order_number: '#9003', total: 300, created_at: '2026-10-26T13:00:00' },
    ] as Order[];
    const alerts = liveAlerts({ ...empty, orders, pendingAlertMinutes: 15 }, now);
    expect(alerts.map((a) => [a.title, a.level])).toEqual([
      ['Zomato order #ZO-1 is waiting', 'urgent'],
      ['Online order #9001 is waiting', 'info'],
    ]);
  });

  it('reports a cash drawer that closed short today, and ignores other days', () => {
    const shiftLogs = [
      { id: 's1', date: '2026-10-26', opening: 3000, cash_in: 9000, cash_out: 1000, closing: 11000, actual_cash: 10880, difference: -120, closed_at: '' },
      { id: 's2', date: '2026-10-25', opening: 3000, cash_in: 9000, cash_out: 1000, closing: 11000, actual_cash: 10000, difference: -1000, closed_at: '' },
    ] as ShiftLog[];
    const alerts = liveAlerts({ ...empty, shiftLogs }, now);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].title).toBe('Cash drawer short by ₹120');
  });
});
