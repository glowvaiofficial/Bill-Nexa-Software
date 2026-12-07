import { describe, it, expect } from 'vitest';
import { paymentStatusFor } from '@/lib/billingAccess';

describe('payment status', () => {
  it('is paid only when a Razorpay invoice has been paid', () => {
    expect(paymentStatusFor({ last_paid_at: '2026-10-17T10:00:00.000Z', subscription_status: 'active', razorpay_subscription_id: 'sub_1' })).toBe('paid');
  });

  it('is pending when a Razorpay subscription exists but nothing has been paid', () => {
    expect(paymentStatusFor({ razorpay_subscription_id: 'sub_1', subscription_status: 'trial' })).toBe('pending');
    expect(paymentStatusFor({ razorpay_subscription_id: 'sub_1', subscription_status: 'active' })).toBe('pending');
  });

  it('is manual when a plan is set without any payment', () => {
    expect(paymentStatusFor({ subscription_status: 'active', plan: 'growth_pro' })).toBe('manual');
    expect(paymentStatusFor({ subscription_status: 'active', subscription_source: 'admin' })).toBe('manual');
  });

  it('is none for a trial with nothing subscribed', () => {
    expect(paymentStatusFor({ subscription_status: 'trial', trial_ends_at: '2026-10-20T00:00:00.000Z' })).toBe('none');
    expect(paymentStatusFor(null)).toBe('none');
  });

  it('never counts a manual grant as paid, even with an expiry date', () => {
    expect(paymentStatusFor({ subscription_status: 'active', subscription_expires_at: '2027-01-01T00:00:00.000Z' })).not.toBe('paid');
  });
});
