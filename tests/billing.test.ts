import { describe, it, expect, beforeAll } from 'vitest';
import { createHmac } from 'crypto';
import { verifyCheckoutSignature, verifyWebhookSignature, appStatusFor, BILLING_PLANS } from '@/lib/billing';

const KEY_SECRET = 'test_key_secret_value';
const WEBHOOK_SECRET = 'test_webhook_secret_value';

beforeAll(() => {
  process.env.RAZOR_PAY_KEY = 'rzp_test_example';
  process.env.RAZOR_PAY_VALUE_SECRET = KEY_SECRET;
  process.env.RAZORPAY_WEBHOOK_SECRET = WEBHOOK_SECRET;
});

const sign = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest('hex');

describe('checkout signature', () => {
  it('accepts the signature Razorpay produces for a completed checkout', () => {
    const sig = sign(KEY_SECRET, 'pay_123|sub_456');
    expect(verifyCheckoutSignature('pay_123', 'sub_456', sig)).toBe(true);
  });

  it('rejects a signature for a different payment or subscription', () => {
    const sig = sign(KEY_SECRET, 'pay_123|sub_456');
    expect(verifyCheckoutSignature('pay_999', 'sub_456', sig)).toBe(false);
    expect(verifyCheckoutSignature('pay_123', 'sub_999', sig)).toBe(false);
  });

  it('rejects a signature made with the wrong secret, and an empty one', () => {
    expect(verifyCheckoutSignature('pay_123', 'sub_456', sign('wrong', 'pay_123|sub_456'))).toBe(false);
    expect(verifyCheckoutSignature('pay_123', 'sub_456', '')).toBe(false);
  });
});

describe('webhook signature', () => {
  const body = JSON.stringify({ event: 'subscription.activated', payload: {} });

  it('accepts a body signed with the webhook secret', () => {
    expect(verifyWebhookSignature(body, sign(WEBHOOK_SECRET, body))).toBe(true);
  });

  it('rejects a changed body or a signature from the key secret', () => {
    expect(verifyWebhookSignature(body.replace('activated', 'cancelled'), sign(WEBHOOK_SECRET, body))).toBe(false);
    expect(verifyWebhookSignature(body, sign(KEY_SECRET, body))).toBe(false);
  });
});

describe('subscription status mapping', () => {
  it('maps Razorpay states onto the app states', () => {
    expect(appStatusFor('active')).toBe('active');
    expect(appStatusFor('authenticated')).toBe('trial');
    expect(appStatusFor('halted')).toBe('halted');
    expect(appStatusFor('cancelled')).toBe('cancelled');
    expect(appStatusFor('completed')).toBe('expired');
    expect(appStatusFor('unknown-state')).toBeNull();
  });
});

describe('plan prices', () => {
  it('matches the prices on the pricing page, in paise', () => {
    expect(BILLING_PLANS.monthly.amount).toBe(499 * 100);
    expect(BILLING_PLANS.yearly.amount).toBe(4999 * 100);
  });
});
