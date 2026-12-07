// The one place a bill's money is worked out. The POS screen, the cart overlay, the saved order and the server check
// (app/api/pos/order) all call this, so what the cashier sees is exactly what is saved and what the server accepts.
//
// All arithmetic is done in whole paise (integers) and rounded once, so a bill can never end up as 100.30000000000001.
//
//   taxable = subtotal - discount          GST is charged on the price AFTER discount, as the GST law requires
//   tax     = taxable x GST %              rounded to the nearest paisa (half up)
//   total   = taxable + tax + extra charges + tips
//
// Extra charges (packaging, service charge) and tips are added after tax, as before. A discount can never exceed the
// subtotal, and no input can be negative, so a negative "tip" or "extra charge" can no longer act as a hidden discount.

export interface BillInput {
  subtotal: number;
  discount?: number;
  taxPercent?: number;
  extraCharges?: number;
  tips?: number;
}

export interface Bill {
  subtotal: number;
  discount: number;
  taxable: number;
  tax: number;
  cgst: number;
  sgst: number;
  extraCharges: number;
  tips: number;
  total: number;
}

// Rupees to whole paise. Anything that is not a finite number counts as 0.
export function toPaise(rupees: unknown): number {
  const n = Number(rupees);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

const fromPaise = (paise: number): number => paise / 100;
const nonNegative = (paise: number): number => (paise > 0 ? paise : 0);

// Half up, with a tiny allowance so 25.499999999999996 (binary noise) still rounds like 25.5.
const roundHalfUp = (x: number): number => Math.round(x + 1e-9);

export function computeBill(input: BillInput): Bill {
  const subtotal = nonNegative(toPaise(input.subtotal));
  const discount = Math.min(subtotal, nonNegative(toPaise(input.discount ?? 0)));
  const taxable = subtotal - discount;
  const rate = Number.isFinite(Number(input.taxPercent)) ? Math.max(0, Number(input.taxPercent)) : 0;
  const tax = roundHalfUp((taxable * rate) / 100);
  // The two halves always add up to the tax. An odd paisa goes to CGST.
  const cgst = Math.ceil(tax / 2);
  const sgst = tax - cgst;
  const extraCharges = nonNegative(toPaise(input.extraCharges ?? 0));
  const tips = nonNegative(toPaise(input.tips ?? 0));
  const total = taxable + tax + extraCharges + tips;
  return {
    subtotal: fromPaise(subtotal),
    discount: fromPaise(discount),
    taxable: fromPaise(taxable),
    tax: fromPaise(tax),
    cgst: fromPaise(cgst),
    sgst: fromPaise(sgst),
    extraCharges: fromPaise(extraCharges),
    tips: fromPaise(tips),
    total: fromPaise(total),
  };
}

// Sum of price x quantity for the lines of a bill, in rupees.
export function subtotalOf(lines: { price: number; qty: number }[]): number {
  return fromPaise(lines.reduce((sum, l) => sum + toPaise(l.price) * (Number.isFinite(Number(l.qty)) ? Number(l.qty) : 0), 0));
}

// A percentage of an amount, to the nearest paisa. The percentage is held between 0 and 100.
export function percentOf(amount: number, percent: number): number {
  const p = Number.isFinite(Number(percent)) ? Math.min(100, Math.max(0, Number(percent))) : 0;
  return fromPaise(roundHalfUp((nonNegative(toPaise(amount)) * p) / 100));
}

// The outlet's service charge on a subtotal.
export function serviceCharge(subtotal: number, percent: number): number {
  const p = Number.isFinite(Number(percent)) ? Math.max(0, Number(percent)) : 0;
  return fromPaise(roundHalfUp((nonNegative(toPaise(subtotal)) * p) / 100));
}
