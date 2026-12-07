import { describe, it, expect } from 'vitest';
import { MAX_IMAGE_BASE64_CHARS, MAX_MODEL_CALLS, MENU_AI_BUDGET_MS, MENU_AI_CALL_TIMEOUT_MS, checkImagePayload, normaliseMenu, toPrice } from '@/lib/menuExtractGuard';

describe('checkImagePayload', () => {
  it('accepts a normal photo and defaults the type to JPEG', () => {
    const r = checkImagePayload('QUJDRA==', undefined);
    expect(r).toEqual({ ok: true, value: { imageBase64: 'QUJDRA==', mimeType: 'image/jpeg' } });
    expect(checkImagePayload('QUJDRA==', 'IMAGE/PNG')).toMatchObject({ ok: true, value: { mimeType: 'image/png' } });
    expect(checkImagePayload('QUJDRA==', 'image/webp').ok).toBe(true);
  });

  it('refuses a missing photo', () => {
    for (const bad of [undefined, null, '', 42, {}]) expect(checkImagePayload(bad, 'image/jpeg')).toMatchObject({ ok: false, status: 400 });
  });

  it('refuses an oversized upload with 413', () => {
    const big = 'A'.repeat(MAX_IMAGE_BASE64_CHARS + 1);
    expect(checkImagePayload(big, 'image/jpeg')).toMatchObject({ ok: false, status: 413 });
    expect(checkImagePayload('A'.repeat(MAX_IMAGE_BASE64_CHARS), 'image/jpeg').ok).toBe(true);
  });

  it('refuses types other than JPEG, PNG and WebP with 415', () => {
    for (const t of ['application/pdf', 'image/svg+xml', 'text/html', 'image/gif', 'video/mp4']) {
      expect(checkImagePayload('QUJDRA==', t)).toMatchObject({ ok: false, status: 415 });
    }
  });

  it('refuses text that is not base64, such as a data URL or markup', () => {
    for (const bad of ['data:image/jpeg;base64,QUJD', '<script>alert(1)</script>', 'not base64!', 'QUJD RA==']) {
      expect(checkImagePayload(bad, 'image/jpeg')).toMatchObject({ ok: false, status: 400 });
    }
  });

  it('caps the AI calls one request can make well below the old 48', () => {
    expect(MAX_MODEL_CALLS).toBeLessThanOrEqual(6);
    expect(MAX_MODEL_CALLS).toBeGreaterThan(0);
  });

  it('keeps Gemini retries inside the route execution window', () => {
    expect(MENU_AI_CALL_TIMEOUT_MS).toBeLessThan(MENU_AI_BUDGET_MS);
    expect(MENU_AI_BUDGET_MS).toBeLessThan(60_000);
  });
});

describe('toPrice', () => {
  it('reads numbers and price text, to the paisa', () => {
    expect(toPrice(229)).toBe(229);
    expect(toPrice('Rs. 129.50')).toBe(129.5);
    expect(toPrice('₹1,299')).toBe(1299);
    expect(toPrice(10.456)).toBe(10.46);
  });
  it('refuses zero, negative, huge, NaN and non-numbers', () => {
    for (const bad of [0, -5, 1_000_001, NaN, Infinity, 'free', '', null, undefined, {}, '-']) expect(toPrice(bad)).toBeNull();
  });
});

describe('normaliseMenu', () => {
  it('keeps real dishes with prices and uppercases categories', () => {
    const out = normaliseMenu({ categories: [{ name: 'starters', items: [{ name: ' Paneer Tikka ', price: 220, notes: '6 pcs' }] }] });
    expect(out.categories).toEqual([{ name: 'STARTERS', items: [{ name: 'Paneer Tikka', price: 220, half_price: null, full_price: 220, notes: '6 pcs' }] }]);
  });

  it('keeps a half price only when it is lower than the full price', () => {
    const out = normaliseMenu({ categories: [{ name: 'a', items: [
      { name: 'Biryani', price: 229, half_price: 129, full_price: 229 },
      { name: 'Wrong', price: 100, half_price: 150 },
      { name: 'Same', price: 100, half_price: 100 },
    ] }] });
    const [a, b, c] = out.categories[0].items;
    expect(a.half_price).toBe(129);
    expect(b.half_price).toBeNull();
    expect(c.half_price).toBeNull();
  });

  it('drops items with no name or no usable price, and empty categories', () => {
    const out = normaliseMenu({ categories: [
      { name: 'x', items: [{ name: '', price: 10 }, { name: 'Free', price: 0 }, { name: 'Neg', price: -4 }, { name: 'Bad', price: 'abc' }] },
      { name: 'y', items: [{ name: 'Good', price: 5 }] },
    ] });
    expect(out.categories).toHaveLength(1);
    expect(out.categories[0].items.map((i) => i.name)).toEqual(['Good']);
  });

  it('cuts long text and caps the amount of menu', () => {
    const long = 'n'.repeat(500);
    const out = normaliseMenu({ categories: [{ name: long, items: [{ name: long, price: 1, notes: long }] }] });
    expect(out.categories[0].name.length).toBe(80);
    expect(out.categories[0].items[0].name.length).toBe(120);
    expect(out.categories[0].items[0].notes?.length).toBe(200);

    const many = { categories: Array.from({ length: 100 }, (_, c) => ({ name: `c${c}`, items: Array.from({ length: 50 }, (_, i) => ({ name: `i${c}-${i}`, price: 10 })) })) };
    const capped = normaliseMenu(many);
    expect(capped.categories.length).toBeLessThanOrEqual(60);
    expect(capped.categories.reduce((n, c) => n + c.items.length, 0)).toBeLessThanOrEqual(600);
  });

  it('copes with garbage from the model', () => {
    for (const bad of [null, undefined, 'text', 42, {}, { categories: 'no' }, { categories: [null, 3, { items: 'x' }] }]) {
      expect(normaliseMenu(bad)).toEqual({ categories: [] });
    }
  });
});
