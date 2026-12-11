// Paying for the plan. The owner chooses 1, 3, 6 or 12 months, is sent to Cashfree's payment page, and
// Cashfree sends them back to /billing. The server confirms every payment, so the browser never has to
// be trusted.
import { auth } from '@/lib/firebase';

export type CheckoutPeriod = 'monthly' | 'yearly';

async function authToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}

// Creates a payment for the chosen months and sends the browser to Cashfree's payment page.
export async function goToPayment(months: number, test = false): Promise<void> {
  const token = await authToken();
  if (!token) throw new Error('Sign in to continue.');
  const res = await fetch('/api/billing/pay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ months, ...(test ? { test: true } : {}) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.payment_session_id) throw new Error(data.error || 'Could not start the payment.');
  await openCheckout(data.payment_session_id, data.mode);
}

declare global {
  interface Window {
    Cashfree?: (opts: { mode: 'sandbox' | 'production' }) => { checkout: (o: { paymentSessionId: string; redirectTarget?: string }) => Promise<unknown> };
  }
}

function loadCashfreeSdk(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Open this in the browser.'));
  if (window.Cashfree) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load the payment page. Check your connection and try again.'));
    document.head.appendChild(s);
  });
}

// Opens Cashfree's hosted checkout for a payment session in this tab. Cashfree returns the owner to /billing.
export async function openCheckout(paymentSessionId: string, mode: 'sandbox' | 'production' = 'production'): Promise<void> {
  await loadCashfreeSdk();
  if (!window.Cashfree) throw new Error('Could not load the payment page. Please try again.');
  await window.Cashfree({ mode }).checkout({ paymentSessionId, redirectTarget: '_self' });
}

// Monthly is one month; yearly is twelve months at the yearly price.
export async function goToCashfreeActivation(period: CheckoutPeriod): Promise<void> {
  return goToPayment(period === 'yearly' ? 12 : 1);
}

// Reads any open payments and the subscription from Cashfree, and updates the outlet.
export async function checkPaymentStatus(): Promise<{ status: string | null; paid_invoices: number }> {
  const token = await authToken();
  if (!token) throw new Error('Sign in again to continue.');
  const res = await fetch('/api/billing/sync', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not check the payment right now.');
  return data;
}

// Cashfree's return parameters, passed to the server to confirm the payment.
export async function confirmReturnedPayment(params: Record<string, string>): Promise<{ ok: boolean; error?: string }> {
  const token = await authToken();
  if (!token) throw new Error('Sign in again to continue.');
  const res = await fetch('/api/billing/payment-return', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok && data.ok !== false, error: data.error };
}
