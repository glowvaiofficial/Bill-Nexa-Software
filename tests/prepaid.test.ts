import { describe, it, expect, beforeAll } from 'vitest';
import { createHmac } from 'crypto';
import { priceFor, addMonths, extendPeriod, paidPlanLabel, verifyPaymentLinkSignature } from '@/lib/billingPrepaid';
import { accessFor } from '@/lib/billingAccess';

const SECRET = 'test_key_secret_for_prepaid';
beforeAll(() => {
  process.env.RAZOR_PAY_KEY = 'rzp_test_example';
  process.env.RAZOR_PAY_VALUE_SECRET = SECRET;
});

describe('prepaid prices', () => {
  it('charges ₹499 for each month, and the yearly price for twelve months', () => {
    expect(priceFor(1)).toBe(49900);
    expect(priceFor(3)).toBe(149700);
    expect(priceFor(6)).toBe(299400);
    expect(priceFor(12)).toBe(499900);
  });

});

describe('adding months', () => {
  const iso = (d: Date) => d.toISOString();

  it('keeps the day of the month when it exists', () => {
    expect(iso(addMonths(new Date('2026-10-17T10:00:00.000Z'), 1))).toBe('2026-11-17T10:00:00.000Z');
    expect(iso(addMonths(new Date('2026-10-17T10:00:00.000Z'), 12))).toBe('2027-10-17T10:00:00.000Z');
  });

  it('uses the last day of a shorter month instead of spilling into the next one (31 Jan + 1 month was 3 March)', () => {
    expect(iso(addMonths(new Date('2027-01-31T10:00:00.000Z'), 1))).toBe('2027-02-28T10:00:00.000Z');
    expect(iso(addMonths(new Date('2028-01-31T10:00:00.000Z'), 1))).toBe('2028-02-29T10:00:00.000Z'); // leap year
    expect(iso(addMonths(new Date('2026-10-31T10:00:00.000Z'), 4))).toBe('2027-02-28T10:00:00.000Z');
    expect(iso(addMonths(new Date('2026-08-31T10:00:00.000Z'), 1))).toBe('2026-09-30T10:00:00.000Z');
    expect(iso(addMonths(new Date('2026-05-30T10:00:00.000Z'), 9))).toBe('2027-02-28T10:00:00.000Z');
  });

  it('crosses a year end and handles 3, 6 and 12 month plans', () => {
    expect(iso(addMonths(new Date('2026-11-30T00:00:00.000Z'), 3))).toBe('2027-02-28T00:00:00.000Z');
    expect(iso(addMonths(new Date('2026-12-15T00:00:00.000Z'), 6))).toBe('2027-06-15T00:00:00.000Z');
  });

  it('never gives back less time than was paid for', () => {
    const start = new Date('2026-01-31T00:00:00.000Z');
    for (const months of [1, 3, 6, 12]) expect(addMonths(start, months).getTime()).toBeGreaterThan(start.getTime());
  });

  it('does not change the date it was given', () => {
    const start = new Date('2026-01-31T00:00:00.000Z');
    addMonths(start, 1);
    expect(iso(start)).toBe('2026-01-31T00:00:00.000Z');
  });
});

describe('extending the paid period', () => {
  const now = new Date('2026-10-17T10:00:00.000Z');

  it('starts from now when nothing is paid yet', () => {
    const p = extendPeriod(null, now, 3);
    expect(p.start.toISOString()).toBe(now.toISOString());
    expect(p.end.toISOString()).toBe(addMonths(now, 3).toISOString());
  });

  it('adds to the end of a period that is still running, so early payment loses no time', () => {
    const end = new Date('2026-11-17T10:00:00.000Z');
    const p = extendPeriod(end, now, 3);
    expect(p.end.toISOString()).toBe(addMonths(end, 3).toISOString());
  });

  it('starts from now when the old period has already ended', () => {
    const p = extendPeriod(new Date('2026-09-01T00:00:00.000Z'), now, 1);
    expect(p.end.toISOString()).toBe(addMonths(now, 1).toISOString());
  });

  it('names the plan for the owner', () => {
    expect(paidPlanLabel(1)).toBe('Monthly, 1 month');
    expect(paidPlanLabel(12)).toBe('Yearly, 12 months');
    expect(paidPlanLabel(3)).toBe('3 months prepaid');
  });
});

describe('payment return signature', () => {
  const payload = { linkId: 'plink_1', referenceId: 'vd123', status: 'paid', paymentId: 'pay_1' };
  const good = createHmac('sha256', SECRET).update('plink_1|vd123|paid|pay_1').digest('hex');

  it('accepts the signature Razorpay produces for the return', () => {
    expect(verifyPaymentLinkSignature({ ...payload, signature: good })).toBe(true);
  });

  it('refuses a changed status or reference', () => {
    expect(verifyPaymentLinkSignature({ ...payload, status: 'created', signature: good })).toBe(false);
    expect(verifyPaymentLinkSignature({ ...payload, referenceId: 'vd999', signature: good })).toBe(false);
    expect(verifyPaymentLinkSignature({ ...payload, signature: '' })).toBe(false);
  });
});

describe('access after the paid period', () => {
  const now = new Date('2026-10-17T10:00:00.000Z');
  it('keeps access while the paid period runs', () => {
    const v = accessFor({ subscription_status: 'active', subscription_current_end: '2026-11-17T10:00:00.000Z', paid_plan_label: '3 months prepaid' }, now);
    expect(v.state).toBe('active');
    expect(v.planName).toBe('3 months prepaid');
  });

  it('locks once the paid period has run out', () => {
    const v = accessFor({ subscription_status: 'active', subscription_current_end: '2026-10-01T10:00:00.000Z' }, now);
    expect(v.state).toBe('locked');
  });
});
