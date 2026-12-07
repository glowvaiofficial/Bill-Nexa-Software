import { createHmac, timingSafeEqual } from 'crypto';
import { adminAuth, adminDb } from '@/lib/firebaseAdmin';
import { TRIAL_DAYS } from '@/lib/billingAccess';

// Razorpay subscriptions for the single Vyapar Deepam plan (monthly or yearly). Server only: the
// key secret and webhook secret never reach the browser.

export type BillingPeriod = 'monthly' | 'yearly';

// Prices in paise (₹499 = 49900). These must match app/pricing/page.tsx.
export const BILLING_PLANS: Record<BillingPeriod, { amount: number; period: 'monthly' | 'yearly'; total_count: number; label: string }> = {
  monthly: { amount: 49900, period: 'monthly', total_count: 120, label: 'Monthly' },
  yearly: { amount: 499900, period: 'yearly', total_count: 10, label: 'Yearly' },
};

export function razorpayKeys() {
  const keyId = process.env.RAZOR_PAY_KEY || '';
  const keySecret = process.env.RAZOR_PAY_VALUE_SECRET || process.env.RAZOR_PAY_VALUE || '';
  if (!keyId || !keySecret) throw new Error('Razorpay keys are not configured (RAZOR_PAY_KEY, RAZOR_PAY_VALUE_SECRET).');
  return { keyId, keySecret };
}

export async function razorpay<T = any>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const { keyId, keySecret } = razorpayKeys();
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64'),
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json?.error?.description || `Razorpay request failed (${res.status})`;
    throw new Error(message);
  }
  return json as T;
}

// The Razorpay plan id for each period. Created once, the first time it is needed, and kept in
// Firestore (billing_config/razorpay_plans) so every server instance uses the same plan.
export async function planIdFor(period: BillingPeriod): Promise<string> {
  const db = adminDb();
  const ref = db.collection('billing_config').doc('razorpay_plans');
  const snap = await ref.get();
  const existing = snap.data()?.[period];
  if (typeof existing === 'string' && existing) return existing;

  const plan = BILLING_PLANS[period];
  const created = await razorpay<{ id: string }>('POST', '/plans', {
    period: plan.period,
    interval: 1,
    item: {
      name: `Vyapar Deepam ${plan.label}`,
      description: `Vyapar Deepam restaurant POS, billed ${plan.period}`,
      amount: plan.amount,
      currency: 'INR',
    },
    notes: { product: 'vyapar-glow', period },
  });
  await ref.set({ [period]: created.id, updated_at: new Date().toISOString() }, { merge: true });
  return created.id;
}

export async function createSubscription(args: {
  period: BillingPeriod;
  ownerUid: string;
  startAtUnix?: number;
}) {
  const planId = await planIdFor(args.period);
  return razorpay<{ id: string; status: string; short_url?: string }>('POST', '/subscriptions', {
    plan_id: planId,
    total_count: BILLING_PLANS[args.period].total_count,
    quantity: 1,
    customer_notify: 1,
    ...(args.startAtUnix ? { start_at: args.startAtUnix } : {}),
    notes: { owner_uid: args.ownerUid, plan: args.period },
  });
}

export async function fetchSubscription(id: string) {
  return razorpay<any>('GET', `/subscriptions/${encodeURIComponent(id)}`);
}

// Checkout returns payment id + subscription id + signature. The signature is HMAC-SHA256 of
// "payment_id|subscription_id" with the key secret. Proves the checkout really completed.
export function verifyCheckoutSignature(paymentId: string, subscriptionId: string, signature: string): boolean {
  const { keySecret } = razorpayKeys();
  const expected = createHmac('sha256', keySecret).update(`${paymentId}|${subscriptionId}`).digest('hex');
  return safeEqual(expected, signature);
}

// Webhook calls are signed with the webhook secret set in the Razorpay dashboard over the raw body.
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!secret) throw new Error('RAZORPAY_WEBHOOK_SECRET is not configured.');
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqual(expected, signature);
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a || '', 'utf8');
  const right = Buffer.from(b || '', 'utf8');
  return left.length === right.length && timingSafeEqual(left, right);
}

// A subscription that has finished its billing cycles ("completed") still has a paid period running
// until its end date. Keep access open until that date; after it, the outlet is expired.
export function appStatusForSubscription(status: string, currentEndUnix?: number | null) {
  if (status === 'completed' && currentEndUnix && currentEndUnix * 1000 > Date.now()) return 'active' as const;
  return appStatusFor(status);
}

// Maps a Razorpay subscription status onto the app's billing status shown in the admin panel.
export function appStatusFor(razorpayStatus: string): 'trial' | 'active' | 'past_due' | 'paused' | 'cancelled' | 'expired' | 'halted' | null {
  switch (razorpayStatus) {
    case 'authenticated':
    case 'created':
      return 'trial';
    case 'active':
      return 'active';
    case 'pending':
      return 'past_due';
    case 'halted':
      return 'halted';
    case 'paused':
      return 'paused';
    case 'cancelled':
      return 'cancelled';
    case 'completed':
    case 'expired':
      return 'expired';
    default:
      return null;
  }
}

// The trial runs from registration (the Firebase Auth account's creation time), whether or not the
// owner has used the app. Idempotent. Accounts that already have a subscription are never changed.
// Accounts whose trial was started later, at setup, are moved back to their registration date.
export async function ensureTrialStarted(uid: string): Promise<void> {
  const db = adminDb();
  const ref = db.collection('users').doc(uid);
  const authUser = await adminAuth().getUser(uid).catch(() => null);
  const registered = authUser?.metadata?.creationTime ? new Date(authUser.metadata.creationTime) : new Date();

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const d = snap.data() || {};
    // A subscription already exists (paid, or set up on Razorpay): its dates belong to Razorpay.
    if (d.razorpay_subscription_id || d.subscription_status === 'active') return;
    const current = d.trial_started_at ? new Date(d.trial_started_at) : null;
    if (current && current.getTime() <= registered.getTime()) return;

    const trialEnd = new Date(registered.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
    tx.set(
      ref,
      {
        plan: 'free_trial',
        subscription_status: d.subscription_status === 'expired' || d.subscription_status === 'cancelled' ? d.subscription_status : 'trial',
        trial_started_at: registered.toISOString(),
        trial_ends_at: trialEnd.toISOString(),
      },
      { merge: true },
    );
  });
}

export type AdminBillingAction =
  | { action: 'extend_trial'; days: number }
  | { action: 'extend_paid'; days: number }
  | { action: 'grant_paid'; period: BillingPeriod }
  | { action: 'lock' };

// Super-admin overrides. Each one is written to admin_audit with what changed, who did it and why.
export async function applyAdminBillingAction(targetUid: string, op: AdminBillingAction, actor: { uid: string; email: string }, reason: string) {
  const db = adminDb();
  const ref = db.collection('users').doc(targetUid);
  const now = new Date();
  const DAY = 24 * 60 * 60 * 1000;

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new Error('Outlet not found.');
    const d = snap.data() || {};
    const before = pick(d);
    const update: Record<string, unknown> = {};

    if (op.action === 'extend_trial') {
      const trialEnd = d.trial_ends_at ? new Date(d.trial_ends_at) : now;
      const base = trialEnd.getTime() > now.getTime() ? trialEnd : now;
      update.trial_ends_at = new Date(base.getTime() + op.days * DAY).toISOString();
      update.trial_extended_days = (Number(d.trial_extended_days) || 0) + op.days;
      if (d.subscription_status !== 'active' && d.subscription_status !== 'past_due') update.subscription_status = 'trial';
    } else if (op.action === 'extend_paid') {
      const end = d.subscription_expires_at ? new Date(d.subscription_expires_at) : now;
      const base = end.getTime() > now.getTime() ? end : now;
      const newEnd = new Date(base.getTime() + op.days * DAY).toISOString();
      update.subscription_expires_at = newEnd;
      update.subscription_current_end = newEnd;
      update.subscription_status = 'active';
      update.razorpay_plan = d.razorpay_plan || 'monthly';
      update.subscription_source = d.razorpay_subscription_id ? 'razorpay' : 'admin';
    } else if (op.action === 'grant_paid') {
      const days = op.period === 'yearly' ? 365 : 30;
      const end = new Date(now.getTime() + days * DAY).toISOString();
      update.subscription_status = 'active';
      update.razorpay_plan = op.period;
      update.subscription_current_start = now.toISOString();
      update.subscription_current_end = end;
      update.subscription_expires_at = end;
      update.subscription_source = 'admin';
    } else if (op.action === 'lock') {
      update.subscription_status = 'expired';
      update.trial_ends_at = now.toISOString();
    }

    tx.set(ref, update, { merge: true });
    const after = { ...before, ...pick({ ...d, ...update }) };
    const auditRef = db.collection('admin_audit').doc();
    tx.set(auditRef, {
      at: now.toISOString(),
      actor_uid: actor.uid,
      actor_email: actor.email,
      action: `billing.${op.action}`,
      target_uid: targetUid,
      target_name: d.restaurant_name || null,
      args: { ...op },
      reason,
      before,
      after,
    });
    return after;
  });
  return result;
}

function pick(d: Record<string, any>) {
  return {
    plan: d.plan ?? null,
    subscription_status: d.subscription_status ?? null,
    trial_started_at: d.trial_started_at ?? null,
    trial_ends_at: d.trial_ends_at ?? null,
    subscription_expires_at: d.subscription_expires_at ?? null,
    razorpay_plan: d.razorpay_plan ?? null,
  };
}
