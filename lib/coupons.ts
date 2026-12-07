import type { Coupon } from '@/types';

export function todayIso() {
  return new Date().toLocaleDateString('en-CA');
}

export function evaluateCoupon(c: Coupon, subtotal: number, today = todayIso()): { ok: boolean; discount: number; message: string } {
  if (!c.active) return { ok: false, discount: 0, message: 'This coupon is paused.' };
  if (c.valid_until && today > c.valid_until) return { ok: false, discount: 0, message: 'This coupon has expired.' };
  if (c.max_uses !== null && c.uses >= c.max_uses) return { ok: false, discount: 0, message: 'This coupon has been used up.' };
  if (subtotal < c.min_order) return { ok: false, discount: 0, message: `Minimum bill for this coupon is ₹${c.min_order}.` };
  const discount = c.type === 'percent'
    ? Math.round((subtotal * c.value) / 100)
    : Math.min(c.value, subtotal);
  return { ok: true, discount, message: `${c.code} applied: −₹${discount}` };
}
