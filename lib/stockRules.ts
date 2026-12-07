// Whether a dish or product may be added to a bill right now. One rule for the counter, the table QR page and the online page,
// so all three agree. Pure.
//
// Unavailable items (the owner switched them off) and items that have run out cannot be sold. Stock is only counted for
// items the owner has chosen to track (`track_stock === true`, set on the Items Stock screen) and for retail products
// (ids start with "prod-"), which are always counted. A dish nobody set up for tracking is never blocked by a stock number
// it never had. Items typed in at the till ("temp-...") have no stock.

export interface Sellable {
  id: string;
  name: string;
  is_available?: boolean;
  track_stock?: boolean;
  stock?: number;
}

export function isStockTracked(item: Pick<Sellable, 'id' | 'track_stock'>): boolean {
  return item.track_stock === true || item.id.startsWith('prod-');
}

// `inCart` is how many of this item (across its portions) are already on the bill; `adding` is how many more are wanted.
// Returns the reason it cannot be sold, or null when it can.
export function sellBlockReason(item: Sellable, inCart: number, adding = 1): string | null {
  if (item.id.startsWith('temp-')) return null;
  if (item.is_available === false) return `${item.name} is unavailable.`;
  if (isStockTracked(item)) {
    const stock = Number(item.stock);
    const left = Number.isFinite(stock) ? Math.max(0, Math.floor(stock) - Math.max(0, inCart)) : 0;
    if (left <= 0) return `${item.name} is out of stock.`;
    if (adding > left) return `Only ${left} of ${item.name} left.`;
  }
  return null;
}
