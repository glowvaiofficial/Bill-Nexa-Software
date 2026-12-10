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
  if (!res.ok || !data.short_url) throw new Error(data.error || 'Could not start the payment.');
  window.location.href = data.short_url;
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
