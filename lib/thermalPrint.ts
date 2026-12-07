import type { Order, PrintStyle } from '@/types';

// Browser printing for thermal rolls. The bill and the kitchen ticket are laid out as text
// with a fixed number of characters per line, the same column counts the ESC/POS builder
// uses (58 mm = 32, 72 mm = 42, 80 mm = 48). Courier is monospaced, so every line lines up.
// Each section is printed on a page exactly as wide as the roll and as tall as its content,
// so a bill never spills onto a second sheet.

export type ThermalPaper = '58mm' | '72mm' | '80mm' | string;
export type ThermalMode = 'bill-kot' | 'bill-only' | 'kot-only';

export interface ThermalDetails {
  name: string;
  address?: string;
  phone?: string;
  fssai?: string;
  gstin?: string;
  footer?: string;
}

// Printable width of each roll, in millimetres. Printers keep a few millimetres at each edge, so text is sized
// for less than the full roll; otherwise the last characters of a line are cut off.
export function columnsFor(paper: ThermalPaper): number {
  if (paper === '58mm' || paper === '58') return 32;
  if (paper === '72mm' || paper === '72') return 42;
  return 48;
}

export function printableMmFor(paper: ThermalPaper): number {
  if (paper === '58mm' || paper === '58') return 44;
  if (paper === '72mm' || paper === '72') return 62;
  return 66;
}

export function rollMmFor(paper: ThermalPaper): number {
  if (paper === '58mm' || paper === '58') return 58;
  if (paper === '72mm' || paper === '72') return 72;
  return 80;
}

// The text size setting decides how many characters fit across the roll. Fewer characters means
// each one prints physically larger, so 'large' is the most readable and is the default; 'compact'
// fits the most text on a line at the smallest size.
export function printColumnsFor(paper: ThermalPaper, size: PrintStyle['size']): number {
  const base = columnsFor(paper);
  if (size === 'compact') return base;
  if (size === 'normal') return Math.round(base * 0.85);
  return Math.round(base * 0.7);
}

export const DEFAULT_PRINT_STYLE: PrintStyle = { font: 'clean-sans', size: 'large' };

// Every face here is monospace on purpose: receipt columns only line up when each character is the
// same width. The font setting changes the typeface and its weight, not the width of a character.
const FONT_FACE: Record<PrintStyle['font'], { family: string; weight: string }> = {
  'clean-sans': { family: 'Consolas, "Lucida Console", "Courier New", Courier, monospace', weight: 'bold' },
  'compact-sans': { family: '"Courier New", Courier, monospace', weight: 'bold' },
  mono: { family: '"Courier New", Courier, monospace', weight: 'normal' },
};

const money = (n: number) => `Rs.${(Math.round((Number(n) || 0) * 100) / 100).toFixed(2)}`;

export function wrapText(text: string, width: number): string[] {
  const out: string[] = [];
  for (const raw of String(text || '').split('\n')) {
    let line = '';
    for (const word of raw.split(/\s+/).filter(Boolean)) {
      let w = word;
      while (w.length > width) {
        if (line) { out.push(line); line = ''; }
        out.push(w.slice(0, width));
        w = w.slice(width);
      }
      if (!line) line = w;
      else if ((line + ' ' + w).length <= width) line += ' ' + w;
      else { out.push(line); line = w; }
    }
    if (line) out.push(line);
  }
  return out.length ? out : [''];
}

// Left text on the left, right text on the right, padded to exactly `cols` characters.
export function row(left: string, right: string, cols: number): string {
  const r = right.length > cols ? right.slice(-cols) : right;
  const room = Math.max(0, cols - r.length - 1);
  const l = left.length > room ? left.slice(0, room) : left;
  return l + ' '.repeat(Math.max(1, cols - l.length - r.length)) + r;
}

export function centre(text: string, cols: number): string {
  const t = text.length > cols ? text.slice(0, cols) : text;
  return ' '.repeat(Math.floor((cols - t.length) / 2)) + t;
}

const dividerLine = (cols: number, ch = '-') => ch.repeat(cols);

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

const orderTypeLabel = (order: Order) => {
  if (order.type === 'dine-in') return order.table_number ? `DINE-IN  Table ${order.table_number}` : 'DINE-IN';
  if (order.type === 'delivery') return 'DELIVERY';
  return 'TAKEAWAY';
};

export interface Line { text: string; bold?: boolean; big?: boolean }

export function billLines(order: Order, paper: ThermalPaper, details: ThermalDetails, style: PrintStyle = DEFAULT_PRINT_STYLE): Line[] {
  const cols = printColumnsFor(paper, style.size);
  const out: Line[] = [];
  // Bold by default: thermal printers (including ones driven through the OS print driver, not
  // just direct ESC/POS) render bold as a heavier, darker strike. On a worn head or a lower
  // density setting, normal-weight text — which is most of a bill's actual content: items,
  // totals, GST, FSSAI, payment method — can come out nearly unreadable while bold stays clear.
  const push = (text: string, bold = true) => out.push({ text, bold });

  if (details.name) for (const l of wrapText(details.name, cols)) push(centre(l.toUpperCase(), cols), true);
  for (const l of wrapText(details.address || '', cols)) if (l) push(centre(l, cols));
  if (details.phone) push(centre(`Ph: ${details.phone}`, cols));
  if (details.fssai) push(centre(`FSSAI Reg No: ${details.fssai}`, cols));
  if (details.gstin) push(centre(`GSTIN: ${details.gstin}`, cols));
  push(dividerLine(cols));

  push(centre(details.gstin ? 'TAX INVOICE' : 'BILL', cols), true);
  if (order.invoice_no) push(row('Invoice', order.invoice_no, cols));
  push(row('Order', order.order_number, cols));
  push(row('Date', formatDate(order.created_at), cols));
  push(row('Time', formatTime(order.created_at), cols));
  push(orderTypeLabel(order));
  if (order.customer_name && order.customer_name !== 'Walk-in Guest') {
    for (const l of wrapText(`Customer: ${order.customer_name}`, cols)) push(l);
  }
  if (order.customer_phone && order.customer_phone !== 'N/A') push(`Phone: ${order.customer_phone}`);
  if (order.taken_by) push(`Served by: ${order.taken_by}`);
  push(dividerLine(cols));

  push(row('Item', 'Amount', cols), true);
  push(dividerLine(cols));
  let subtotal = 0;
  for (const item of order.items) {
    const amount = (Number(item.price) || 0) * item.qty;
    subtotal += amount;
    const wrapped = wrapText(`${item.qty} x ${item.item_name}`, cols - 12);
    wrapped.forEach((part, i) => {
      if (i === 0) push(row(part, money(amount), cols));
      else push(part);
    });
  }
  push(dividerLine(cols));

  push(row('Subtotal', money(subtotal), cols));
  if (order.discount > 0) push(row('Discount', `-${money(order.discount)}`, cols));
  if ((order.extra_charges || 0) > 0) push(row('Service and extra charges', `+${money(order.extra_charges || 0)}`, cols));
  if ((order.tips || 0) > 0) push(row('Tips', `+${money(order.tips || 0)}`, cols));
  if ((order.cgst || 0) > 0 || (order.sgst || 0) > 0) {
    const half = order.tax_rate ? `${(order.tax_rate / 2).toFixed(order.tax_rate % 2 ? 1 : 0)}%` : '';
    push(row(`CGST ${half}`.trim(), money(order.cgst || 0), cols));
    push(row(`SGST ${half}`.trim(), money(order.sgst || 0), cols));
  }
  push(dividerLine(cols, '='));
  push(row('GRAND TOTAL', money(order.total), cols), true);
  push(dividerLine(cols, '='));

  if (order.payments && order.payments.length > 0) {
    for (const p of order.payments) push(row(p.method.toUpperCase(), money(p.amount), cols));
  } else {
    push(row('PAID BY', String(order.payment_method || 'cash').toUpperCase(), cols));
  }
  if (order.points_redeemed) push(row('Points redeemed', String(order.points_redeemed), cols));
  if (order.points_earned) push(row('Points earned', String(order.points_earned), cols));
  push('');
  const footer = details.footer || `Thank you for visiting ${details.name || 'us'}!`;
  for (const l of wrapText(footer, cols)) push(centre(l, cols), true);
  push(centre('Please visit us again', cols));
  return out;
}

export function kotLines(order: Order, paper: ThermalPaper, restaurantName = '', style: PrintStyle = DEFAULT_PRINT_STYLE): Line[] {
  const cols = printColumnsFor(paper, style.size);
  const out: Line[] = [];
  // Bold by default, same reasoning as billLines above — a KOT that's hard to read in a hot,
  // busy kitchen is worse than a slightly heavier-looking ticket.
  const push = (text: string, bold = true, big = false) => out.push({ text, bold, big });

  for (const l of wrapText(restaurantName, cols)) if (l) push(centre(l.toUpperCase(), cols), true);
  push(centre('KITCHEN ORDER TICKET', cols), true);
  push(dividerLine(cols));
  push(centre(order.table_number ? `TABLE ${order.table_number}` : orderTypeLabel(order), cols), true, true);
  push(centre(order.order_number, cols), true);
  push(row(orderTypeLabel(order).split('  ')[0], formatTime(order.created_at), cols));
  push(dividerLine(cols));
  for (const item of order.items) {
    for (const part of wrapText(`${item.qty} x ${item.item_name}`, cols)) push(part, true);
  }
  push(dividerLine(cols));
  if (order.special_request) {
    for (const part of wrapText(`NOTE: ${order.special_request}`, cols)) push(part, true);
    push(dividerLine(cols));
  }
  return out;
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const renderLines = (lines: Line[]) =>
  lines
    .map((l) => {
      const cls = [l.bold ? 'b' : '', l.big ? 'big' : ''].filter(Boolean).join(' ');
      return cls ? `<span class="${cls}">${escapeHtml(l.text)}</span>` : escapeHtml(l.text);
    })
    .join('\n');

// Height of a section on the roll, in millimetres, plus room for the cutter to clear the text.
function sectionHeightMm(lines: Line[], fontPt: number): number {
  const pt = lines.reduce((sum, l) => sum + (l.big ? fontPt * 2 * 1.15 : fontPt * 1.2), 0);
  const feedMm = 12;
  return Math.ceil(pt / 2.8346) + feedMm;
}

// One printable document: every copy, each section on a page the width of the roll and the
// height of its own content. Chrome honours named pages, so the bill and the KOT can differ.
export function thermalDocument(
  order: Order,
  mode: ThermalMode,
  paper: ThermalPaper,
  details: ThermalDetails,
  copies = 1,
  style: PrintStyle = DEFAULT_PRINT_STYLE
): string {
  const cols = printColumnsFor(paper, style.size);
  const printable = printableMmFor(paper);
  const roll = rollMmFor(paper);
  const charMm = printable / cols;
  const fontPt = (charMm * 2.8346) / 0.6;
  const face = FONT_FACE[style.font] ?? FONT_FACE[DEFAULT_PRINT_STYLE.font];

  const bill = mode !== 'kot-only' ? billLines(order, paper, details, style) : [];
  const kot = mode !== 'bill-only' ? kotLines(order, paper, details.name, style) : [];
  // A page shorter than it is wide prints sideways (landscape). A short section such as a KOT
  // would otherwise come out rotated, so every section is kept taller than the roll is wide.
  const portraitHeight = (h: number, rollMm: number) => Math.max(h, rollMm + 10);
  const billH = bill.length ? sectionHeightMm(bill, fontPt) : 0;
  const kotH = kot.length ? sectionHeightMm(kot, fontPt) : 0;

  const sections: string[] = [];
  const total = Math.max(1, copies);
  for (let i = 1; i <= total; i++) {
    if (bill.length) {
      const lines = total > 1 ? [{ text: centre(`COPY ${i} OF ${total}`, cols), bold: true }, ...bill] : bill;
      sections.push(`<pre class="sec bill">${renderLines(lines)}</pre>`);
    }
    if (kot.length) {
      sections.push(`<pre class="sec kot">${renderLines(kot)}</pre>`);
    }
  }

  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(order.order_number)}</title>
<style>
@page billpage { size: ${roll}mm ${portraitHeight(billH, roll)}mm; margin: 0; }
@page kotpage { size: ${roll}mm ${portraitHeight(kotH, roll)}mm; margin: 0; }
html, body { margin: 0; padding: 0; background: #fff; color: #000; }
pre.sec { margin: 0; padding: 0; width: ${printable}mm; font-family: ${face.family}; font-size: ${fontPt.toFixed(2)}pt; line-height: 1.2; white-space: pre; font-weight: ${face.weight}; }
pre.bill { page: billpage; break-after: page; }
pre.kot { page: kotpage; break-after: page; }
pre.sec:last-child { break-after: auto; }
.b { font-weight: bold; }
.big { font-size: ${(fontPt * 2).toFixed(2)}pt; line-height: 1.1; }
</style></head><body>
${sections.join('\n')}
</body></html>`;
}

// Opens the browser print dialog for a thermal document, without showing the screen layout.
export function printThermal(html: string) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc) { frame.remove(); return; }
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } finally {
      setTimeout(() => frame.remove(), 3000);
    }
  }, 250);
}
