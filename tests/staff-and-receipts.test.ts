import { describe, it, expect } from 'vitest';
import { canOpen } from '@/lib/staff';
import { getMaxChars, generateReceiptESCPOS } from '@/lib/escpos';
import type { Order } from '@/types';

describe('role access', () => {
  it('lets the owner into System Settings', () => {
    expect(canOpen('owner', '/settings')).toBe(true);
  });

  it('keeps cashiers out of System Settings', () => {
    expect(canOpen('cashier', '/settings')).toBe(false);
  });
});

describe('thermal receipts', () => {
  it('fits 58mm and 80mm paper', () => {
    expect(getMaxChars('58mm')).toBe(32);
    expect(getMaxChars('80mm')).toBe(48);
  });

  it('prints the outlet footer message when one is set', () => {
    const order = {
      id: 'ord-1',
      order_number: '#0001',
      invoice_no: 'INV-00001',
      created_at: '2026-06-01T10:00:00.000Z',
      type: 'takeaway',
      payment_method: 'cash',
      customer_name: 'Walk-in Guest',
      customer_phone: 'N/A',
      items: [{ id: 'oi-1', menu_item_id: 'm1', item_name: 'Veg Fried Rice', qty: 1, price: 120, variant: 'full' }],
      subtotal: 120,
      tax: 0,
      discount: 0,
      total: 120,
      status: 'completed',
    } as unknown as Order;

    const bytes = generateReceiptESCPOS(order, '80mm', { name: 'Test Cafe', footer: 'Visit us again soon' });
    const text = Buffer.from(bytes).toString('latin1');
    expect(bytes.length).toBeGreaterThan(0);
    expect(text).toContain('Visit us again soon');
  });
});
