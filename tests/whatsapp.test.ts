import { describe, it, expect } from 'vitest';
import { buildWhatsAppBill } from '@/lib/whatsappBill';
import { receiptOutlet, outletName } from '@/lib/receiptOutlet';
import type { Order } from '@/types';

const order = {
  id: 'ord-1',
  order_number: '#4986',
  invoice_no: 'INV-00007',
  type: 'dine-in',
  table_number: 1,
  payment_method: 'cash',
  total: 1358,
  tax: 0,
  discount: 0,
  created_at: '2026-10-05T18:05:00.000Z',
  customer_name: 'Walk-in Guest',
  customer_phone: 'N/A',
  items: [
    { id: 'a', menu_item_id: 'm1', item_name: 'Chicken Family Biryani (2 Persons)', qty: 1, price: 520, variant: 'full' },
    { id: 'b', menu_item_id: 'm2', item_name: 'Veg. Family Biryani (2 Persons)', qty: 2, price: 419, variant: 'full' },
  ],
} as unknown as Order;

const profile = { restaurant_name: 'Sathveek Nalla Biryani House', phone: '9441782469', address: 'Palasa, Srikakulam', gstin: '37ABCDE1234F1Z5', upi_id: 'sathveek@upi' };

describe('owner name everywhere', () => {
  it('uses the owner profile name, and the built-in name only when the owner has none', () => {
    expect(outletName(profile)).toBe('Sathveek Nalla Biryani House');
    expect(outletName({})).toBe('');
    expect(outletName(null)).toBe('');
  });
});

describe('WhatsApp bill', () => {
  const text = buildWhatsAppBill(order, receiptOutlet(profile), 'https://example.test/receipt?id=4986');

  it('opens with the owner name and details', () => {
    expect(text.split('\n')[0]).toBe('*Sathveek Nalla Biryani House*');
    expect(text).toContain('Palasa, Srikakulam');
    expect(text).toContain('📞 9441782469');
    expect(text).toContain('GSTIN: 37ABCDE1234F1Z5');
  });

  it('shows the saved order number and invoice, not a new one', () => {
    expect(text).toContain('Bill INV-00007');
    expect(text).toContain('Order #4986');
  });

  it('shows the same totals as the saved order', () => {
    expect(text).toContain('Subtotal: ₹1358.00');
    expect(text).toContain('TOTAL: ₹1358.00');
    expect(text).toContain('1 x Chicken Family Biryani (2 Persons)');
    expect(text).toContain('2 x Veg. Family Biryani (2 Persons)');
  });

  it('never shows the built-in name, and shows the receipt link and UPI ID', () => {
    expect(text).not.toContain('My Restaurant');
    expect(text).toContain('View bill: https://example.test/receipt?id=4986');
    expect(text).toContain('Pay via UPI: sathveek@upi');
  });

  it('leaves out the UPI line when the owner has not set one', () => {
    const plain = buildWhatsAppBill(order, receiptOutlet({ ...profile, upi_id: '' }), 'https://x.test/r');
    expect(plain).not.toContain('Pay via UPI');
  });
});
