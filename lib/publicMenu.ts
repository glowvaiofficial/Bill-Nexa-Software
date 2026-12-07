// Loads an outlet's public menu through the rate-limited server route. Guest pages (online
// ordering, table QR) use this instead of reading menu_items/menu_categories from Firestore directly.

export interface PublicMenuResponse {
  outlet: Record<string, unknown>;
  categories: Record<string, unknown>[];
  items: Record<string, unknown>[];
  // False when the outlet cannot take new orders right now (its trial has ended with no active plan).
  ordersOpen: boolean;
}

export async function fetchPublicMenu(outletId: string): Promise<PublicMenuResponse> {
  const res = await fetch(`/api/public-menu/${encodeURIComponent(outletId)}`, { cache: 'no-store' });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || 'Could not load the menu.');
  return {
    outlet: body.outlet || {},
    categories: Array.isArray(body.categories) ? body.categories : [],
    items: Array.isArray(body.items) ? body.items : [],
    ordersOpen: body.orders_open !== false,
  };
}
