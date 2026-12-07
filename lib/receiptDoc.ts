import type { Order } from '@/types';
import type { ReceiptOutlet } from '@/lib/receiptOutlet';

// The public receipt document behind a digital bill link (receipts/{receipt_id}).
// Firestore rejects a whole document if any field is undefined, so every value here is set,
// using null or an empty string where there is nothing to show.
//
// The id is a random 128-bit value, not the order number. The order number is short, repeats between outlets and can
// be counted through, so anyone could read other restaurants' bills by trying numbers, and two outlets could land on
// the same id. The link IS the secret: whoever has it can see that one bill. The customer's phone number is not on the
// public document at all.
export function newReceiptId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const isReceiptId = (value: unknown): value is string => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);

export function receiptFromOrder(order: Order, outlet: ReceiptOutlet, fallbackOwnerId: string | null) {
  const subtotal = order.items.reduce((sum, i) => sum + (Number(i.price) || 0) * i.qty, 0);
  return {
    order_number: order.order_number,
    owner_id: order.owner_id || fallbackOwnerId || null,
    ...outlet,
    type: order.type,
    table_number: order.table_number ?? null,
    customer_name: order.customer_name || 'Walk-in Guest',
    items: order.items.map((i) => ({
      item_name: i.item_name,
      qty: i.qty,
      price: Number(i.price) || 0,
      variant: i.variant || 'full',
    })),
    subtotal,
    discount: order.discount || 0,
    tax: order.tax || 0,
    total: order.total,
    payment_method: order.payment_method,
    created_at: order.created_at,
  };
}

