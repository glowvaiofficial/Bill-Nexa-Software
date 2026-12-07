import type { Order } from '@/types';
import type { ReceiptOutlet } from '@/lib/receiptOutlet';

// The WhatsApp bill. It is built from the order that was saved, so its number, items and totals
// are the same as the bill the POS prints and Order History shows.

const money = (n: number) => `₹${(Math.round((Number(n) || 0) * 100) / 100).toFixed(2)}`;

export function buildWhatsAppBill(order: Order, outlet: ReceiptOutlet, billUrl: string): string {
  const divider = '━━━━━━━━━━━━━━━━━━━━';
  const created = new Date(order.created_at);
  const dateStr = created.toLocaleDateString('en-IN');
  const timeStr = created.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  const subtotal = order.items.reduce((sum, i) => sum + (Number(i.price) || 0) * i.qty, 0);
  const itemLines = order.items.map((i) => `• ${i.qty} x ${i.item_name}   ${money((Number(i.price) || 0) * i.qty)}`);

  const placeLine = order.type === 'dine-in' && order.table_number
    ? `🍽️ Table ${order.table_number}`
    : `🛍️ ${String(order.type).toUpperCase()}`;
  const guest = order.customer_name && order.customer_name !== 'Walk-in Guest' ? `👤 ${order.customer_name}` : '';

  const paid = order.payments && order.payments.length > 0
    ? order.payments.map((p) => `${p.method.toUpperCase()} ${money(p.amount)}`).join(' + ')
    : String(order.payment_method || 'cash').toUpperCase();

  const lines = [
    outlet.restaurant_name ? `*${outlet.restaurant_name}*` : '',
    outlet.restaurant_address,
    outlet.restaurant_phone ? `📞 ${outlet.restaurant_phone}` : '',
    outlet.restaurant_gstin ? `GSTIN: ${outlet.restaurant_gstin}` : '',
    divider,
    `🧾 *Bill ${order.invoice_no || order.order_number}*`,
    `Order ${order.order_number}`,
    `📅 ${dateStr}   ⏰ ${timeStr}`,
    placeLine,
    guest,
    divider,
    ...itemLines,
    divider,
    `Subtotal: ${money(subtotal)}`,
    (order.discount || 0) > 0 ? `Discount: -${money(order.discount)}` : '',
    (order.extra_charges || 0) > 0 ? `Charges: +${money(order.extra_charges || 0)}` : '',
    (order.tips || 0) > 0 ? `Tips: +${money(order.tips || 0)}` : '',
    (order.cgst || 0) > 0 ? `CGST: ${money(order.cgst || 0)}` : '',
    (order.sgst || 0) > 0 ? `SGST: ${money(order.sgst || 0)}` : '',
    `*TOTAL: ${money(order.total)}*`,
    `💳 Paid by ${paid}`,
    '',
    `🧾 View bill: ${billUrl}`,
    outlet.restaurant_upi ? `📲 Pay via UPI: ${outlet.restaurant_upi}` : '',
    '',
    outlet.restaurant_name ? `Thank you for visiting ${outlet.restaurant_name}! 🙏` : 'Thank you for visiting us! 🙏',
  ];
  return lines.filter((line) => line !== '').join('\n');
}
