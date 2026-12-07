import { describe, it, expect } from 'vitest';
import { billLines, kotLines, row, centre, wrapText, columnsFor, thermalDocument } from '@/lib/thermalPrint';
import type { Order } from '@/types';

const order = {
  id: 'ord-1',
  order_number: '#5716',
  invoice_no: 'INV-00001',
  type: 'dine-in',
  table_number: 4,
  status: 'completed',
  payment_method: 'cash',
  total: 440,
  tax: 0,
  discount: 0,
  created_at: '2026-10-05T04:21:49.157Z',
  customer_name: 'Walk-in Guest',
  customer_phone: 'N/A',
  items: [
    { id: 'a', menu_item_id: 'm1', item_name: 'Chicken Fried Rice (1 Person)', qty: 1, price: 130, variant: 'half' },
    { id: 'b', menu_item_id: 'm2', item_name: 'Chilli Chicken (Dry/Gravy) (1 Person)', qty: 2, price: 150, variant: 'half' },
    { id: 'c', menu_item_id: 'm3', item_name: 'Chicken 65 (1 Person)', qty: 1, price: 160, variant: 'half' },
  ],
} as unknown as Order;

const details = { name: 'Sathveek Nalla\'s Restaurant', address: 'Palasa', phone: '9441782469', gstin: '36ABCDE1234F1Z5' };

describe('thermal layout', () => {
  it('uses 48 columns on 80 mm, 42 on 72 mm and 32 on 58 mm', () => {
    expect(columnsFor('80mm')).toBe(48);
    expect(columnsFor('72mm')).toBe(42);
    expect(columnsFor('58mm')).toBe(32);
  });

  it('keeps every bill line within the paper width', () => {
    for (const paper of ['80mm', '58mm'] as const) {
      const cols = columnsFor(paper);
      for (const line of billLines(order, paper, details)) {
        expect(line.text.length).toBeLessThanOrEqual(cols);
      }
    }
  });

  it('right-aligns amounts to the last column', () => {
    const line = row('Subtotal', 'Rs.440.00', 48);
    expect(line.length).toBe(48);
    expect(line.endsWith('Rs.440.00')).toBe(true);
    expect(line.startsWith('Subtotal')).toBe(true);
  });

  it('centres a heading within the paper width', () => {
    const c = centre('BILL', 48);
    expect(c.trim()).toBe('BILL');
    expect(c.length).toBeLessThanOrEqual(48);
    expect(c.indexOf('B')).toBeGreaterThan(10);
  });

  it('prints each item with its quantity and line amount', () => {
    const text = billLines(order, '80mm', details).map((l) => l.text).join('\n');
    expect(text).toContain('1 x Chicken Fried Rice');
    expect(text).toContain('2 x Chilli Chicken');
    expect(text).toContain('Rs.300.00');
    expect(text).toContain('GRAND TOTAL');
    expect(text).toContain('Rs.440.00');
    expect(text).toContain('INV-00001');
  });

  it('wraps long item names instead of cutting them', () => {
    const parts = wrapText('Chilli Chicken (Dry/Gravy) (1 Person) extra long name here', 20);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(20);
  });

  it('builds a kitchen ticket with the table and items, and no prices', () => {
    const text = kotLines(order, '80mm').map((l) => l.text).join('\n');
    expect(text).toContain('KITCHEN ORDER TICKET');
    expect(text).toContain('TABLE 4');
    expect(text).toContain('2 x Chilli Chicken');
    expect(text).not.toContain('Rs.');
  });

  it('produces one page setting for the roll and one section per printed part', () => {
    const html = thermalDocument(order, 'bill-kot', '80mm', details, 2);
    expect(html).toContain('@page billpage { size: 80mm');
    expect(html).toContain('@page kotpage { size: 80mm');
    expect(html).toContain('Courier New');
    // two copies, each a bill and a KOT
    expect((html.match(/<pre class="sec /g) || []).length).toBe(4);
    expect(html).not.toContain('Copy Bill Text');
    expect(html).not.toContain('Close Window');
  });
});
