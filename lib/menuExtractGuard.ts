// Limits and clean-up for the menu photo reader (app/api/extract-menu). Every request spends money on a paid AI key, so
// the rules here decide what is worth sending to it and what comes back is shrunk to something sane before it reaches the
// menu editor. Pure functions, no server imports.

// The browser shrinks a photo to about 1400 px before sending it, which is a few hundred KB. This leaves generous room
// while refusing a multi-megabyte upload that is only there to run up the bill.
export const MAX_IMAGE_BASE64_CHARS = 4_000_000;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MENU_AI_BUDGET_MS = 42_000;
export const MENU_AI_CALL_TIMEOUT_MS = 15_000;

// The most AI calls one request may make, whatever happens. It used to be keys x models x retries (up to 48).
export const MAX_MODEL_CALLS = 6;

// One outlet: this many reads an hour and a day.
export const HOURLY_LIMIT = 10;
export const DAILY_LIMIT = 30;

export type Checked<T> = { ok: true; value: T } | { ok: false; error: string; status: number };

export function checkImagePayload(imageBase64: unknown, mimeType: unknown): Checked<{ imageBase64: string; mimeType: string }> {
  if (typeof imageBase64 !== 'string' || !imageBase64) {
    return { ok: false, status: 400, error: 'No menu photo was received. Please choose the photo again.' };
  }
  if (imageBase64.length > MAX_IMAGE_BASE64_CHARS) {
    return { ok: false, status: 413, error: 'That photo is too large. Choose a smaller photo or take it again at a lower quality.' };
  }
  const type = typeof mimeType === 'string' && mimeType ? mimeType.toLowerCase() : 'image/jpeg';
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(type)) {
    return { ok: false, status: 415, error: 'Use a JPEG, PNG or WebP photo.' };
  }
  // Plain base64 only: no data-URL prefix, no stray text sent through as a "photo".
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(imageBase64)) {
    return { ok: false, status: 400, error: 'The photo could not be read. Please choose it again.' };
  }
  return { ok: true, value: { imageBase64, mimeType: type } };
}

const MAX_CATEGORIES = 60;
const MAX_ITEMS_TOTAL = 600;
const MAX_PRICE = 1_000_000;

export function toPrice(v: unknown): number | null {
  let n: number | null = null;
  if (typeof v === 'number' && Number.isFinite(v)) n = v;
  else if (typeof v === 'string') {
    // The first number in the text: "Rs. 129.50" is 129.5 and "₹1,299" is 1299 (stripping every non-digit left ".129.50").
    const found = v.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    n = found ? Number(found[0]) : null;
  }
  if (n === null || n <= 0 || n > MAX_PRICE) return null;
  return Math.round(n * 100) / 100;
}

export interface ExtractedItem {
  name: string;
  price: number;
  half_price: number | null;
  full_price: number | null;
  notes?: string;
}

// Whatever the model returned, as the shape the menu editor expects. Prices must be real positive numbers, names and notes
// are cut to a sensible length, and the amount of menu is capped, so a confused or manipulated answer cannot flood the editor.
export function normaliseMenu(parsed: any): { categories: { name: string; items: ExtractedItem[] }[] } {
  const raw = Array.isArray(parsed?.categories) ? parsed.categories.slice(0, MAX_CATEGORIES) : [];
  let remaining = MAX_ITEMS_TOTAL;
  const categories = raw
    .map((c: any) => {
      const items: ExtractedItem[] = [];
      for (const it of Array.isArray(c?.items) ? c.items : []) {
        if (remaining <= 0) break;
        const name = String(it?.name ?? '').trim().slice(0, 120);
        const full = toPrice(it?.full_price) ?? toPrice(it?.price);
        const price = toPrice(it?.price) ?? full;
        if (!name || price === null) continue;
        const half = toPrice(it?.half_price);
        items.push({
          name,
          price,
          // A half portion only makes sense when it costs less than the full one.
          half_price: half !== null && half < price ? half : null,
          full_price: full,
          notes: it?.notes ? String(it.notes).slice(0, 200) : undefined,
        });
        remaining--;
      }
      return { name: String(c?.name || 'MENU').trim().toUpperCase().slice(0, 80), items };
    })
    .filter((c: { items: ExtractedItem[] }) => c.items.length > 0);
  return { categories };
}
