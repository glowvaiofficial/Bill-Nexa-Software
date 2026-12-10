// Prepaid plans: the owner pays for 1, 3, 6 or 12 months in one Cashfree payment. The paid period is
// extended from its current end (or from now, if it has ended), so paying again early adds to the time
// already paid. No autopay: nothing is charged again unless the owner pays again.
import { adminDb } from '@/lib/firebaseAdmin';
import { cashfree } from '@/lib/cashfree';
import { refreshPaymentTotals } from '@/lib/billingSync';
import { SITE_URL } from '@/lib/constants';

export const MONTH_OPTIONS = [1, 3, 6, 12] as const;
export type MonthOption = (typeof MONTH_OPTIONS)[number];

const MONTHLY_RATE_PAISE = 49900; // ₹499 a month
const YEARLY_PAISE = 499900; // ₹4,999 for twelve months
const BASE_URL = SITE_URL;

// Price for a number of months, in paise. Twelve months is the yearly price.
export function priceFor(months: number): number {
  if (months === 12) return YEARLY_PAISE;
  return MONTHLY_RATE_PAISE * months;
}

// Adds calendar months, keeping the day of the month where it exists and otherwise using the last day of the month.
// (Plain setMonth rolled 31 Jan + 1 month over to 3 March, handing out free days.) Worked out in UTC, so the result does
// not depend on the server's time zone.
export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

// The new end of the paid period: extend the current paid period, or start from now if it has ended.
export function extendPeriod(currentEnd: Date | null, now: Date, months: number): { start: Date; end: Date } {
  const base = currentEnd && currentEnd.getTime() > now.getTime() ? currentEnd : now;
  return { start: now, end: addMonths(base, months) };
}

export function paidPlanLabel(months: number): string {
  if (months === 1) return 'Monthly, 1 month';
  if (months === 12) return 'Yearly, 12 months';
  return `${months} months prepaid`;
}

// Creates a Cashfree payment link for the period and records it as created. Cashfree sends the owner
// back to our billing page when they finish.
export async function createPaymentLink(args: { ownerUid: string; months: number; name: string; phone: string; email: string; testAmountPaise?: number }) {
  const amount = args.testAmountPaise ?? priceFor(args.months); // paise
  const ref = `bn${Date.now().toString(36)}${args.ownerUid.slice(0, 8)}`.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  const phone = /^[6-9]\d{9}$/.test(args.phone) ? args.phone : '';
  if (!phone) throw new Error('A valid 10-digit mobile number is needed to pay.');
  const body: Record<string, unknown> = {
    link_id: ref,
    link_amount: amount / 100,
    link_currency: 'INR',
    link_purpose: args.testAmountPaise ? 'Bill Nexa: test payment' : `Bill Nexa: ${paidPlanLabel(args.months)}`,
    customer_details: { customer_name: args.name.slice(0, 80) || 'Outlet owner', customer_phone: phone, ...(args.email ? { customer_email: args.email } : {}) },
    link_partial_payments: false,
    link_notify: { send_sms: false, send_email: false },
    link_auto_reminders: false,
    link_expiry_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    link_meta: { return_url: `${BASE_URL}/billing?ref=${ref}`, notify_url: `${BASE_URL}/api/billing/cashfree-webhook` },
    link_notes: { owner_uid: args.ownerUid, months: String(args.months) },
  };
  const link = await cashfree<{ link_id: string; link_url: string }>('POST', '/links', body);
  const db = adminDb();
  await db.collection('billing_payments').doc(ref).set({
    owner_uid: args.ownerUid,
    reference_id: ref,
    months: args.months,
    amount,
    status: 'created',
    payment_link_id: link.link_id || ref,
    short_url: link.link_url,
    provider: 'cashfree',
    ...(args.testAmountPaise ? { test: true } : {}),
    created_at: new Date().toISOString(),
  });
  await db.collection('users').doc(args.ownerUid).set({ payment_pending_ref: ref }, { merge: true });
  return { reference_id: ref, short_url: link.link_url, amount };
}

// Applies a paid payment link once: checks Cashfree says it is paid, extends the period, and writes the
// ledger row. Safe to call from the return page, the webhook and the status check: the second call does nothing.
export async function applyPaidPayment(referenceId: string): Promise<'applied' | 'already' | 'not_paid' | 'unknown'> {
  if (!referenceId) return 'unknown';
  const db = adminDb();
  const ref = db.collection('billing_payments').doc(referenceId);
  const snap = await ref.get();
  if (!snap.exists) return 'unknown';
  const p = snap.data() as Record<string, any>;
  if (p.status === 'paid') return 'already';

  const link = await cashfree<{ link_status: string }>('GET', `/links/${encodeURIComponent(String(p.payment_link_id))}`);
  if (link.link_status !== 'PAID') return 'not_paid';

  // The order that actually succeeded, so the ledger can point at the real payment.
  const orders = await cashfree<{ order_id?: string; cf_order_id?: string | number; order_status?: string }[]>('GET', `/links/${encodeURIComponent(String(p.payment_link_id))}/orders?status=PAID`).catch(() => []);
  const first = Array.isArray(orders) ? orders[0] : undefined;
  const paymentId = first?.order_id || (first?.cf_order_id != null ? String(first.cf_order_id) : null);
  const now = new Date();
  const userRef = db.collection('users').doc(p.owner_uid);

  const ledgerRef = db.collection('billing_ledger').doc(`pay_${referenceId}`);
  const outcome = await db.runTransaction(async (tx): Promise<'applied' | 'already'> => {
    const fresh = await tx.get(ref);
    if ((fresh.data() as any)?.status === 'paid') return 'already';
    // The ledger row is written together with the extension, so a row that already exists means this payment was
    // already applied, even if its status was changed back afterwards. Never extend the same payment twice.
    if ((await tx.get(ledgerRef)).exists) {
      tx.set(ref, { status: 'paid', paid_at: now.toISOString(), payment_id: paymentId }, { merge: true });
      return 'already';
    }
    const user = (await tx.get(userRef)).data() || {};
    const currentEnd = user.subscription_current_end || user.subscription_expires_at;
    const period = extendPeriod(currentEnd ? new Date(currentEnd) : null, now, Number(p.months) || 1);
    const wasActive = user.subscription_status === 'active' && user.subscription_current_end && new Date(user.subscription_current_end).getTime() > now.getTime();
    tx.set(
      userRef,
      {
        subscription_status: 'active',
        subscription_source: 'prepaid',
        paid_plan_label: paidPlanLabel(Number(p.months) || 1),
        subscription_current_start: wasActive && user.subscription_current_start ? user.subscription_current_start : period.start.toISOString(),
        subscription_current_end: period.end.toISOString(),
        subscription_expires_at: period.end.toISOString(),
        payment_pending_ref: null,
      },
      { merge: true },
    );
    tx.set(
      ledgerRef,
      {
        type: 'invoice.paid',
        owner_uid: p.owner_uid,
        subscription_id: null,
        status: 'paid',
        plan: paidPlanLabel(Number(p.months) || 1),
        months: Number(p.months) || 1,
        amount_paid: Number(p.amount) || 0,
        currency: 'INR',
        invoice_id: referenceId,
        invoice_number: null,
        invoice_url: p.short_url || null,
        payment_id: paymentId,
        period_start: period.start.toISOString(),
        period_end: period.end.toISOString(),
        event_at: now.toISOString(),
        created_at: now.toISOString(),
      },
      { merge: true },
    );
    tx.set(ref, { status: 'paid', paid_at: now.toISOString(), payment_id: paymentId }, { merge: true });
    return 'applied';
  });
  if (outcome === 'applied') await refreshPaymentTotals(p.owner_uid);
  return outcome;
}

// Every payment attempt ends in one of these states. Open ones are checked again by the sync.
//   created   : waiting for the customer (a failed attempt keeps the link open)
//   partial   : part of the amount paid; the period is not extended until the full amount is paid
//   paid      : paid, period extended (final)
//   expired   : the link ran out (final)
//   cancelled : cancelled by us or by Cashfree (final)
export const OPEN_STATUSES = ['created', 'partial'] as const;

// Reads the payment link from Cashfree and moves our record to match. This is the one place a payment's
// outcome is decided, so the webhook, the return page, the cron and the admin all agree.
export async function syncPaymentLink(referenceId: string): Promise<string> {
  const db = adminDb();
  const ref = db.collection('billing_payments').doc(referenceId);
  const snap = await ref.get();
  if (!snap.exists) return 'unknown';
  const p = snap.data() as Record<string, any>;
  if (p.status === 'paid' || p.status === 'expired' || p.status === 'cancelled') return p.status;

  const link = await cashfree<{ link_status: string }>('GET', `/links/${encodeURIComponent(String(p.payment_link_id))}`);
  if (link.link_status === 'PAID') {
    const result = await applyPaidPayment(referenceId);
    return result === 'applied' || result === 'already' ? 'paid' : 'created';
  }

  const next = link.link_status === 'EXPIRED' ? 'expired' : link.link_status === 'CANCELLED' ? 'cancelled' : link.link_status === 'PARTIALLY_PAID' ? 'partial' : 'created';
  // Written inside a transaction that refuses to touch a payment that has reached a final state in the meantime. Another
  // caller (the webhook, the return page) may have marked this payment paid while Cashfree was being asked; an unconditional
  // write here used to put a paid payment back to "created", and the next sweep then extended the subscription again.
  const wrote = await db.runTransaction(async (tx) => {
    const fresh = (await tx.get(ref)).data() as Record<string, any> | undefined;
    if (fresh && (fresh.status === 'paid' || fresh.status === 'expired' || fresh.status === 'cancelled')) return fresh.status as string;
    tx.set(
      ref,
      {
        status: next,
        checked_at: new Date().toISOString(),
      },
      { merge: true },
    );
    return next;
  });
  if (wrote === next && (next === 'expired' || next === 'cancelled')) {
    await db.collection('users').doc(p.owner_uid).set({ payment_pending_ref: null }, { merge: true });
  }
  return wrote;
}

// Checks every open payment the outlet has.
export async function syncPrepaidPayments(ownerUid: string): Promise<number> {
  const db = adminDb();
  const open = await db.collection('billing_payments').where('owner_uid', '==', ownerUid).where('status', 'in', [...OPEN_STATUSES]).get();
  let applied = 0;
  for (const d of open.docs) {
    if ((await syncPaymentLink(d.id)) === 'paid') applied += 1;
  }
  return applied;
}

// Checks every open payment for every outlet. Run by the scheduled job and by the admin panel.
export async function sweepOpenPayments(): Promise<{ checked: number; paid: number; closed: number }> {
  const db = adminDb();
  const open = await db.collection('billing_payments').where('status', 'in', [...OPEN_STATUSES]).limit(300).get();
  let paid = 0;
  let closed = 0;
  for (const d of open.docs) {
    const outcome = await syncPaymentLink(d.id).catch(() => 'error');
    if (outcome === 'paid') paid += 1;
    if (outcome === 'expired' || outcome === 'cancelled') closed += 1;
  }
  return { checked: open.size, paid, closed };
}
