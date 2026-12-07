import { auth } from '@/lib/firebase';

// Tells Theft Control about a discount a staff member just saved. Best effort: a failure here never
// holds up the sale. The server checks the saved bill or table before it writes the record.
export async function logStaffDiscount(target: string, amount: number): Promise<void> {
  try {
    const token = await auth.currentUser?.getIdToken();
    await fetch('/api/theft/discount-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ target, amount }),
    });
  } catch {
    // Ignored on purpose; see above.
  }
}

// Tells Theft Control about a menu change the app has just saved (price, new item, deleted item). Best effort.
export async function logMenuChange(kind: 'price_changed' | 'menu_item_added' | 'menu_item_deleted', itemName: string, before: unknown, after: unknown): Promise<void> {
  try {
    const token = await auth.currentUser?.getIdToken();
    await fetch('/api/theft/menu-change', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify({ kind, item_name: itemName, before, after }),
    });
  } catch {
    // Ignored: the menu change itself has already been saved.
  }
}

// A refusal from the server (for example a discount above the limit). Shown to the cashier as it is.
export class ServerRefused extends Error {}

// Saves a bill through the server, which applies the role, discount and approval rules and writes the audit record.
export async function saveBillThroughServer(order: unknown): Promise<void> {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch('/api/pos/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
    body: JSON.stringify({ order }),
  });
  if (res.ok) return;
  const data = await res.json().catch(() => ({}));
  if (res.status === 403 || res.status === 400 || res.status === 409) throw new ServerRefused(data.error || 'The bill was not saved.');
  throw new Error('Could not save this order. Please check your connection and try again.');
}
