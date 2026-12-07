import { describe, it, expect } from 'vitest';
import { receiptFromOrder, newReceiptId, isReceiptId } from '@/lib/receiptDoc';
import { receiptOutlet } from '@/lib/receiptOutlet';
import type { Order } from '@/types';

const order = {
  id: 'ord-1',
  order_number: '#2958453',
  type: 'dine-in',
  table_number: null,
  payment_method: 'cash',
  total: 130,
  tax: 0,
  discount: 0,
  customer_name: 'Meena',
  customer_phone: '9876543210',
  created_at: '2026-10-06T10:00:00.000Z',
  items: [{ id: 'a', menu_item_id: 'm1', item_name: 'Veg Fried Rice', qty: 1, price: 130, variant: 'full' }],
} as unknown as Order;

describe('receipt id', () => {
  it('is 128 random bits as 32 hex characters, never the order number', () => {
    const id = newReceiptId();
    expect(id).toMatch(/^[a-f0-9]{32}$/);
    expect(isReceiptId(id)).toBe(true);
    expect(id).not.toContain('2958453');
  });

  it('does not repeat', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => newReceiptId()));
    expect(ids.size).toBe(1000);
  });

  it('refuses anything that is not a random receipt id', () => {
    for (const bad of ['2958453', '#2958453', 'ord-1', '', 'A'.repeat(32), 'g'.repeat(32), 'a'.repeat(31), 'a'.repeat(33), null, undefined, 42]) {
      expect(isReceiptId(bad)).toBe(false);
    }
  });
});

describe('receipt document', () => {
  it('never contains an undefined value, which Firestore would reject', () => {
    const doc = receiptFromOrder(order, receiptOutlet({ restaurant_name: 'Test Cafe' }), null);
    const hasUndefined = (v: unknown): boolean =>
      v === undefined || (typeof v === 'object' && v !== null && Object.values(v).some(hasUndefined));
    expect(hasUndefined(doc)).toBe(false);
    expect(doc.owner_id).toBeNull();
    expect(doc.restaurant_name).toBe('Test Cafe');
    expect(doc.total).toBe(130);
  });

  it('does not carry the customer phone number, because the document is readable by anyone with the link', () => {
    const doc = receiptFromOrder(order, receiptOutlet({ restaurant_name: 'Test Cafe' }), 'owner-1');
    expect(JSON.stringify(doc)).not.toContain('9876543210');
    expect('customer_phone' in doc).toBe(false);
    expect(doc.customer_name).toBe('Meena');
    expect(doc.owner_id).toBe('owner-1');
  });
});
