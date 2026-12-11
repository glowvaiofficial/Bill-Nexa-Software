import { createHmac, timingSafeEqual } from 'crypto';

// Cashfree Payment Gateway, server only. The app id and secret never reach the browser.
// CASHFREE_APP_ID and CASHFREE_SECRET_KEY are the production keys; set CASHFREE_ENV=sandbox to use test keys.

const API_VERSION = '2023-08-01';

export function cashfreeKeys() {
  const appId = (process.env.CASHFREE_APP_ID || '').trim();
  const secret = (process.env.CASHFREE_SECRET_KEY || '').trim();
  if (!appId || !secret) throw new Error('Cashfree keys are not configured (CASHFREE_APP_ID, CASHFREE_SECRET_KEY).');
  return { appId, secret };
}

export function cashfreeMode(): 'sandbox' | 'production' {
  return process.env.CASHFREE_ENV === 'sandbox' ? 'sandbox' : 'production';
}

function baseUrl() {
  return process.env.CASHFREE_ENV === 'sandbox' ? 'https://sandbox.cashfree.com/pg' : 'https://api.cashfree.com/pg';
}

export async function cashfree<T = any>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown): Promise<T> {
  const { appId, secret } = cashfreeKeys();
  const res = await fetch(`${baseUrl()}${path}`, {
    method,
    headers: {
      'x-client-id': appId,
      'x-client-secret': secret,
      'x-api-version': API_VERSION,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.message || `Cashfree request failed (${res.status})`);
  }
  return json as T;
}

// Cashfree signs a webhook as base64(HMAC-SHA256(timestamp + rawBody)) with the same secret key.
export function verifyCashfreeWebhook(rawBody: string, signature: string, timestamp: string): boolean {
  const { secret } = cashfreeKeys();
  const expected = createHmac('sha256', secret).update(timestamp + rawBody).digest('base64');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature || '');
  return a.length === b.length && timingSafeEqual(a, b);
}
