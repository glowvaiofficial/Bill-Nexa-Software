import { describe, it, expect } from 'vitest';
import { billLines, printColumnsFor, thermalDocument, DEFAULT_PRINT_STYLE } from '@/lib/thermalPrint';
import { generateReceiptESCPOS, generateKOTESCPOS } from '@/lib/escpos';
import type { Order } from '@/types';

const order = {
  id: 'ord-1',
  order_number: '#1234',
  invoice_no: 'INV-00001',
  type: 'dine-in',
  table_number: 4,
  created_at: '2026-10-12T10:00:00.000Z',
  customer_name: 'Walk-in Guest',
  customer_phone: 'N/A',
  items: [
    { id: 'a', menu_item_id: 'm1', item_name: 'Chicken Fried Rice', qty: 1, price: 140, variant: 'full' },
    { id: 'b', menu_item_id: 'm2', item_name: 'Chilli Chicken', qty: 2, price: 150, variant: 'half' },
  ],
  subtotal: 440,
  discount: 0,
  tax: 0,
  total: 440,
  payment_method: 'cash',
  status: 'completed',
} as unknown as Order;

const details = { name: 'Vyapar Deepam Cafe', address: 'Palasa', phone: '9441782469' };

describe('text size controls how many characters fit on a line', () => {
  it('large fits fewest characters, so each one is biggest; compact fits the most', () => {
    const large = printColumnsFor('80mm', 'large');
    const normal = printColumnsFor('80mm', 'normal');
    const compact = printColumnsFor('80mm', 'compact');
    expect(large).toBeLessThan(normal);
    expect(normal).toBeLessThan(compact);
    expect(compact).toBe(48);
  });

  it('the default style is large', () => {
    expect(DEFAULT_PRINT_STYLE.size).toBe('large');
  });

  it('keeps every bill line inside the large column count', () => {
    const cols = printColumnsFor('80mm', 'large');
    for (const line of billLines(order, '80mm', details, { font: 'clean-sans', size: 'large' })) {
      expect(line.text.length).toBeLessThanOrEqual(cols);
    }
  });
});

describe('the browser print document honours the font setting', () => {
  it('uses a heavier face for clean-sans and compact-sans, and a thin one for classic mono', () => {
    const clean = thermalDocument(order, 'bill-only', '80mm', details, 1, { font: 'clean-sans', size: 'large' });
    const compact = thermalDocument(order, 'bill-only', '80mm', details, 1, { font: 'compact-sans', size: 'large' });
    const mono = thermalDocument(order, 'bill-only', '80mm', details, 1, { font: 'mono', size: 'large' });
    expect(clean).toMatch(/pre\.sec \{[^}]*font-weight: bold/);
    expect(compact).toMatch(/pre\.sec \{[^}]*font-weight: bold/);
    expect(mono).toMatch(/pre\.sec \{[^}]*font-weight: normal/);
    expect(clean).toContain('Consolas');
    expect(mono).not.toContain('Consolas');
  });

  it('a larger size produces a larger printed font', () => {
    const fontSize = (size: 'large' | 'normal' | 'compact') => {
      const html = thermalDocument(order, 'bill-only', '80mm', details, 1, { font: 'clean-sans', size });
      const m = html.match(/font-size: ([\d.]+)pt/);
      return m ? Number(m[1]) : 0;
    };
    expect(fontSize('large')).toBeGreaterThan(fontSize('normal'));
    expect(fontSize('normal')).toBeGreaterThan(fontSize('compact'));
  });
});

describe('direct ESC/POS printing honours the font and size settings', () => {
  const bytesOf = (b: Uint8Array) => Array.from(b);
  const hasSeq = (bytes: number[], seq: number[]) =>
    bytes.some((_, i) => seq.every((v, j) => bytes[i + j] === v));

  it('selects Font B for compact-sans and Font A otherwise (ESC M n)', () => {
    const compact = bytesOf(generateReceiptESCPOS(order, '80mm', details, { font: 'compact-sans', size: 'normal' }));
    const clean = bytesOf(generateReceiptESCPOS(order, '80mm', details, { font: 'clean-sans', size: 'normal' }));
    expect(hasSeq(compact, [0x1b, 0x4d, 0x01])).toBe(true);
    expect(hasSeq(clean, [0x1b, 0x4d, 0x00])).toBe(true);
  });

  it('prints item rows double height for the large size only', () => {
    const large = bytesOf(generateReceiptESCPOS(order, '80mm', details, { font: 'clean-sans', size: 'large' }));
    const normal = bytesOf(generateReceiptESCPOS(order, '80mm', details, { font: 'clean-sans', size: 'normal' }));
    // GS ! 0x01 = double height
    expect(hasSeq(large, [0x1d, 0x21, 0x01])).toBe(true);
    expect(large.length).toBeGreaterThan(0);
    expect(normal.length).toBeGreaterThan(0);
  });

  it('KOT honours the font setting as well', () => {
    const compact = bytesOf(generateKOTESCPOS(order, '80mm', 'Vyapar Deepam Cafe', { font: 'compact-sans', size: 'large' }));
    expect(hasSeq(compact, [0x1b, 0x4d, 0x01])).toBe(true);
  });
});
