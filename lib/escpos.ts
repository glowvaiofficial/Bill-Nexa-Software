import { Order } from '@/types';

// Helper byte builder for ESC/POS commands
export class ESCPOSBuilder {
  private buffer: number[] = [];

  constructor() {
    this.init();
  }

  public init(): this {
    this.buffer.push(0x1b, 0x40); // ESC @ (Initialize printer)
    return this;
  }

  public alignCenter(): this {
    this.buffer.push(0x1b, 0x61, 0x01); // ESC a 1
    return this;
  }

  public alignLeft(): this {
    this.buffer.push(0x1b, 0x61, 0x00); // ESC a 0
    return this;
  }

  public alignRight(): this {
    this.buffer.push(0x1b, 0x61, 0x02); // ESC a 2
    return this;
  }

  public bold(enable: boolean = true): this {
    this.buffer.push(0x1b, 0x45, enable ? 0x01 : 0x00); // ESC E n
    return this;
  }

  public setFont(font: 0 | 1): this {
    // ESC M n — 0 = Font A (12x24 dots, the printer default), 1 = Font B (9x17, smaller and denser)
    this.buffer.push(0x1b, 0x4d, font);
    return this;
  }

  public setSize(widthScale: number = 0, heightScale: number = 0): this {
    // GS ! n (n = (widthScale << 4) | heightScale)
    const n = ((widthScale & 0x07) << 4) | (heightScale & 0x07);
    this.buffer.push(0x1d, 0x21, n);
    return this;
  }

  public text(str: string): this {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(str);
    for (let i = 0; i < bytes.length; i++) {
      this.buffer.push(bytes[i]);
    }
    return this;
  }

  public line(str: string = ''): this {
    if (str) this.text(str);
    this.buffer.push(0x0a); // LF
    return this;
  }

  public feed(lines: number = 3): this {
    this.buffer.push(0x1b, 0x64, Math.max(1, Math.min(10, lines))); // ESC d n
    return this;
  }

  public cut(): this {
    this.feed(3);
    this.buffer.push(0x1d, 0x56, 0x42, 0x00); // GS V B 0 (Partial Cut)
    return this;
  }

  public getBytes(): Uint8Array {
    return new Uint8Array(this.buffer);
  }
}

// Character width per physical paper size, at the printer's default Font A (12x24 dots).
// "auto-fit" and known 80mm printer model names fall through to the 80mm width.
export function getMaxChars(paperWidth: string): number {
  if (paperWidth === '58mm' || paperWidth === '58') return 32;
  if (paperWidth === '72mm' || paperWidth === '72') return 42;
  return 48; // 80mm and all other/unknown widths (incl. 'auto-fit', printer model names)
}

export interface EscposStyle { font: 'clean-sans' | 'compact-sans' | 'mono'; size: 'normal' | 'large' | 'compact' }

// Font A fits getMaxChars() characters per line. Font B is 9 dots wide instead of 12, so it fits
// 4/3 as many — used only for the 'compact-sans' setting, which is meant to fit more on the roll.
function escposMaxChars(paperWidth: string, style: EscposStyle): number {
  const base = getMaxChars(paperWidth);
  return style.font === 'compact-sans' ? Math.round((base * 4) / 3) : base;
}

// Utility to format table row strings with exact width for 58mm (32 chars) or 80mm (48 chars)
export function formatRow(left: string, right: string, width: number = 48): string {
  const maxLeftLen = width - right.length - 1;
  const truncatedLeft = left.length > maxLeftLen ? left.substring(0, maxLeftLen) : left;
  const paddingLen = width - truncatedLeft.length - right.length;
  const padding = ' '.repeat(Math.max(1, paddingLen));
  return `${truncatedLeft}${padding}${right}`;
}

export function formatThreeColRow(col1: string, col2: string, col3: string, width: number = 48): string {
  // col1 = Item, col2 = Qty, col3 = Price / Amount
  const col2Width = width <= 32 ? 4 : 5;
  const col3Width = width <= 32 ? 9 : 11;
  const col1Width = width - col2Width - col3Width;

  const c1 = col1.length > col1Width ? col1.substring(0, col1Width) : col1.padEnd(col1Width, ' ');
  const c2 = col2.padStart(col2Width, ' ');
  const c3 = col3.padStart(col3Width, ' ');

  return `${c1}${c2}${c3}`;
}

export interface ReceiptDetails {
  name: string;
  address?: string;
  phone?: string;
  fssai?: string;
  gstin?: string;
  footer?: string;
}

function wrapText(text: string, width: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (word.length > width) {
      if (current) { lines.push(current); current = ''; }
      for (let i = 0; i < word.length; i += width) lines.push(word.substring(i, i + width));
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > width) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// Generate ESC/POS byte array for Bill Receipt — mirrors the on-screen ReceiptModal layout
export function generateReceiptESCPOS(
  order: Order,
  paperWidth: '58mm' | '72mm' | '80mm' | string = '80mm',
  details: ReceiptDetails = { name: 'MY RESTAURANT' },
  style: EscposStyle = { font: 'clean-sans', size: 'large' }
): Uint8Array {
  const builder = new ESCPOSBuilder();
  builder.setFont(style.font === 'compact-sans' ? 1 : 0);
  const maxChars = escposMaxChars(paperWidth, style);
  const divider = '-'.repeat(maxChars);
  const doubleDivider = '='.repeat(maxChars);

  const formattedDate = new Date(order.created_at).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  const formattedTime = new Date(order.created_at).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const cleanOrderNumber = order.order_number.startsWith('#') ? order.order_number : `#${order.order_number.replace('HFC-', '')}`;
  const restaurantName = details.name || 'MY RESTAURANT';
  const cleanName = restaurantName.toUpperCase();

  // 1. Header
  builder.alignCenter();
  builder.bold(true);
  // On 58mm paper (32 max chars), double width setSize(1, 1) limits line capacity to 16 chars.
  // Any name > 14 chars or paperWidth === '58mm' MUST use setSize(0, 1) (double height, normal width) to prevent mid-word line split.
  const is58mm = paperWidth === '58mm' || paperWidth === '58';
  if (!is58mm && cleanName.length <= 14) {
    builder.setSize(1, 1);
  } else {
    builder.setSize(0, 1); // Double height, normal width for crisp, bold, un-truncated header
  }
  wrapText(cleanName, maxChars).forEach((line) => builder.line(line));
  builder.setSize(0, 0);
  if (details.address) {
    wrapText(details.address, maxChars).forEach((line) => builder.line(line));
  }
  if (details.phone) builder.line(`Ph: ${details.phone}`);
  if (details.fssai) builder.line(`FSSAI Reg No: ${details.fssai}`);
  if (details.gstin) builder.line(`GSTIN: ${details.gstin}`);
  builder.line(divider);

  // 2. Order Details
  builder.alignLeft();
  builder.bold(true);
  builder.line(formatRow(`Order #: ${cleanOrderNumber}`, `Date: ${formattedDate}`, maxChars));
  builder.line(formatRow(`Type: ${order.type.toUpperCase()}`, `Time: ${formattedTime}`, maxChars));
  builder.line(`Customer: ${order.customer_name || 'Walk-in Guest'}`);
  if (order.customer_phone) {
    builder.line(`Phone: ${order.customer_phone}`);
  }
  builder.line(divider);

  // 3. Items Table Header
  builder.bold(true);
  builder.line(formatThreeColRow('ITEM', 'QTY', 'AMOUNT', maxChars));
  builder.line(divider);

  // 4. Items Table Rows
  // Long item names wrap onto continuation lines instead of being cut off.
  const col1Width = maxChars - (maxChars <= 32 ? 4 : 5) - (maxChars <= 32 ? 9 : 11);
  let itemsSubtotal = 0;
  order.items.forEach((item) => {
    const nameWithVariant = item.variant === 'half' ? `${item.item_name} (Half)` : item.item_name;
    const lineAmount = item.price * item.qty;
    itemsSubtotal += lineAmount;
    const nameLines = wrapText(nameWithVariant, col1Width);
    if (style.size === 'large') builder.setSize(0, 1);
    builder.line(formatThreeColRow(nameLines[0] || '', `${item.qty}`, `Rs.${lineAmount.toFixed(2)}`, maxChars));
    nameLines.slice(1).forEach((line) => builder.line(line));
    if (style.size === 'large') builder.setSize(0, 0);
  });

  builder.line(divider);

  // 5. Totals — same rows and order as ReceiptModal: Subtotal, GST, Discount, Extras, Tips, Grand Total
  const taxAmount = order.tax || 0;
  const discountAmount = order.discount || 0;
  const extraCharges = order.extra_charges || 0;
  const tips = order.tips || 0;

  builder.line(formatRow('Subtotal', `Rs.${itemsSubtotal.toFixed(2)}`, maxChars));
  if (taxAmount > 0) {
    const cgst = order.cgst ?? taxAmount / 2;
    const sgst = order.sgst ?? taxAmount - cgst;
    const rate = (order.tax_rate ?? 0) / 2;
    builder.line(formatRow(`CGST ${rate}%`, `Rs.${cgst.toFixed(2)}`, maxChars));
    builder.line(formatRow(`SGST ${rate}%`, `Rs.${sgst.toFixed(2)}`, maxChars));
  }
  if (discountAmount > 0) builder.line(formatRow('Discount', `-Rs.${discountAmount.toFixed(2)}`, maxChars));
  if (extraCharges > 0) builder.line(formatRow('Extra Charges', `Rs.${extraCharges.toFixed(2)}`, maxChars));
  if (tips > 0) builder.line(formatRow('Tips', `Rs.${tips.toFixed(2)}`, maxChars));

  builder.bold(true);
  builder.setSize(0, 1);
  builder.line(formatRow('GRAND TOTAL', `Rs.${order.total.toFixed(2)}`, maxChars));
  builder.setSize(0, 0);
  if (order.invoice_no) builder.line(formatRow('Invoice No:', order.invoice_no, maxChars));
  if (order.payments?.length) {
    order.payments.forEach((p) => builder.line(formatRow(`Paid ${p.method.toUpperCase()}:`, `Rs.${p.amount.toFixed(2)}`, maxChars)));
  } else {
    builder.line(formatRow('Payment Method:', order.payment_method.toUpperCase(), maxChars));
  }
  builder.line(doubleDivider);

  // 6. Footer
  builder.alignCenter();
  builder.line('SCAN TO PAY VIA UPI / QR');
  builder.line(divider);
  builder.bold(true);
  builder.line(details.footer || `Thank you for visiting ${restaurantName}!`);
  builder.line('Please Visit Us Again!');
  builder.line('--- POWERED BY VYAPAR DEEPAM ---');

  // Cut paper
  builder.cut();

  return builder.getBytes();
}

// Generate ESC/POS byte array for KOT (Kitchen Order Ticket)
export function generateKOTESCPOS(
  order: Order,
  paperWidth: '58mm' | '72mm' | '80mm' | string = '80mm',
  restaurantName: string = '',
  style: EscposStyle = { font: 'clean-sans', size: 'large' }
): Uint8Array {
  const builder = new ESCPOSBuilder();
  builder.setFont(style.font === 'compact-sans' ? 1 : 0);
  const maxChars = escposMaxChars(paperWidth, style);
  const divider = '-'.repeat(maxChars);
  const doubleDivider = '='.repeat(maxChars);
  if (restaurantName) {
    const nameText = restaurantName.toUpperCase().slice(0, maxChars);
    builder.bold(true);
    builder.line(' '.repeat(Math.max(0, Math.floor((maxChars - nameText.length) / 2))) + nameText);
    builder.bold(false);
    builder.line(divider);
  }

  const formattedTime = new Date(order.created_at).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const cleanOrderNumber = order.order_number.startsWith('#') ? order.order_number : `#${order.order_number.replace('HFC-', '')}`;

  // 1. KOT Header
  builder.alignCenter();
  builder.bold(true);
  builder.setSize(0, 1); // Double height, normal width for clear title without clipping
  builder.line('*** KITCHEN ORDER TICKET (KOT) ***');
  builder.setSize(1, 1);
  builder.line(`TOKEN: ${cleanOrderNumber}`);
  builder.setSize(0, 0);
  builder.line(`Type: ${order.type.toUpperCase()}`);
  builder.line(`Time: ${formattedTime}`);
  builder.line(doubleDivider);

  // 2. Items List
  builder.alignLeft();
  builder.bold(true);
  builder.line(formatRow('ITEM NAME', 'QTY', maxChars));
  builder.bold(false);
  builder.line(divider);

  order.items.forEach((item) => {
    const nameWithVariant = item.variant === 'half' ? `${item.item_name} (Half)` : item.item_name;
    builder.bold(true);
    // Double height for kitchen visibility; 'compact' keeps items at normal height for a shorter ticket.
    builder.setSize(0, style.size === 'compact' ? 0 : 1);
    builder.line(formatRow(nameWithVariant, `x${item.qty}`, maxChars));
    builder.setSize(0, 0);
    builder.bold(false);
    builder.line(divider);
  });

  if (order.special_request) {
    builder.bold(true);
    builder.line(`NOTE: ${order.special_request}`);
    builder.bold(false);
    builder.line(divider);
  }

  // Cut paper
  builder.cut();

  return builder.getBytes();
}

// Generate ESC/POS byte array for Test Hardware Print
export function generateTestPrintESCPOS(paperWidth: '58mm' | '72mm' | '80mm' | string = '80mm', restaurantName: string = 'MY RESTAURANT'): Uint8Array {
  const builder = new ESCPOSBuilder();
  const maxChars = getMaxChars(paperWidth);
  const divider = '='.repeat(maxChars);

  builder.alignCenter();
  builder.bold(true);
  const cleanName = (restaurantName || 'MY RESTAURANT').toUpperCase();
  const is58mm = paperWidth === '58mm' || paperWidth === '58';
  if (!is58mm && cleanName.length <= 14) {
    builder.setSize(1, 1);
  } else {
    builder.setSize(0, 1);
  }
  builder.line(`${cleanName} POS`);
  builder.setSize(0, 0);
  builder.line('DIRECT WEB HARDWARE PRINT TEST');
  builder.line(divider);
  builder.alignLeft();
  builder.line('[OK] Web Bluetooth / WebUSB ESC/POS: OK');
  builder.line('[OK] Driverless Hardware Thermal Print: OK');
  builder.line('[OK] Auto-Cut Command: OK');
  builder.line(`[OK] Paper Calibration: ${paperWidth}`);
  builder.line(`[OK] Timestamp: ${new Date().toLocaleString('en-IN')}`);
  builder.line(divider);
  builder.alignCenter();
  builder.bold(true);
  builder.line('SUCCESS! PRINTER READY FOR LIVE POS');
  builder.bold(false);
  builder.line('--- POWERED BY VYAPAR DEEPAM ---');
  builder.cut();

  return builder.getBytes();
}
