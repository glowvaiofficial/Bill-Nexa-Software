// One place that decides what an outlet's plan is, how many trial days are left, and whether the app
// is open to it. Used by the workspace, the Settings plan card, the expiry pop-up and the admin panel,
// so they can never disagree. Pure: no server or Firebase imports.

export const TRIAL_DAYS = 7;

export interface BillingFields {
  trial_started_at?: string | null;
  trial_ends_at?: string | null;
  subscription_status?: string | null;
  subscription_expires_at?: string | null;
  subscription_current_start?: string | null;
  subscription_current_end?: string | null;
  subscription_start_at?: string | null;
  razorpay_plan?: string | null;
  razorpay_subscription_id?: string | null;
  last_paid_at?: string | null;
  paid_total_paise?: number | null;
  subscription_source?: string | null;
  plan?: string | null;
  paid_plan_label?: string | null;
  payment_pending_ref?: string | null;
}

// trial: free plan in its trial. active: paid and current. grace: paid but a renewal payment is failing
// (still open, with a warning). locked: trial over or subscription ended; the app shows the pop-up.
export type AccessState = 'trial' | 'active' | 'grace' | 'locked';

export interface BillingView {
  state: AccessState;
  planName: string;
  statusLine: string;
  trialStart: Date | null;
  trialEnd: Date | null;
  daysLeft: number | null;
  periodStart: Date | null;
  periodEnd: Date | null;
  subscriptionStart: Date | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function daysUntil(end: Date | null, now: Date): number | null {
  if (!end) return null;
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / DAY_MS));
}

export function accessFor(p: BillingFields | null | undefined, now: Date = new Date()): BillingView {
  const trialStart = toDate(p?.trial_started_at);
  const trialEnd = toDate(p?.trial_ends_at);
  const status = p?.subscription_status || 'trial';
  const periodEnd = toDate(p?.subscription_current_end) || toDate(p?.subscription_expires_at);
  const periodStart = toDate(p?.subscription_current_start);
  const subscriptionStart = toDate(p?.subscription_start_at);
  const paidPlanName =
    p?.paid_plan_label ||
    (p?.razorpay_plan === 'yearly' ? 'Yearly plan' : p?.razorpay_plan === 'monthly' ? 'Monthly plan' : 'Paid plan');

  const base = { trialStart, trialEnd, periodStart, periodEnd, subscriptionStart };

  // A paid period that has run out locks the outlet until the owner pays for more months.
  if (status === 'active' && periodEnd && periodEnd.getTime() < now.getTime()) {
    return {
      ...base,
      state: 'locked',
      planName: 'Paid period ended',
      statusLine: `Your paid period ended on ${fmt(periodEnd)}. Pay for more months to continue.`,
      daysLeft: 0,
    };
  }

  if (status === 'active') {
    return {
      ...base,
      state: 'active',
      planName: paidPlanName,
      statusLine: periodEnd ? `Renews ${fmt(periodEnd)}` : 'Active',
      daysLeft: daysUntil(periodEnd, now),
    };
  }
  if (status === 'past_due') {
    return {
      ...base,
      state: 'grace',
      planName: paidPlanName,
      statusLine: 'A renewal payment failed. Razorpay is retrying; update your payment method to avoid interruption.',
      daysLeft: daysUntil(periodEnd, now),
    };
  }

  const inTrial = status === 'trial' && (!trialEnd || now.getTime() < trialEnd.getTime());
  if (inTrial) {
    const left = daysUntil(trialEnd, now);
    return {
      ...base,
      state: 'trial',
      planName: 'Free plan',
      statusLine: trialEnd ? `Free trial, ${left} ${left === 1 ? 'day' : 'days'} left (ends ${fmt(trialEnd)})` : 'Free trial, starting now',
      daysLeft: left,
    };
  }

  // Trial over, or a subscription that has halted, paused, been cancelled or expired.
  const endedName = status === 'trial' ? 'Free trial ended' : status === 'cancelled' ? 'Subscription cancelled' : status === 'paused' ? 'Subscription paused' : status === 'halted' ? 'Subscription stopped' : 'Subscription ended';
  return {
    ...base,
    state: 'locked',
    planName: endedName,
    statusLine: status === 'trial' && trialEnd ? `Your trial ended on ${fmt(trialEnd)}.` : 'Choose a plan to continue.',
    daysLeft: 0,
  };
}

// What the money side looks like, separate from access. Only a successful Razorpay invoice counts as paid.
//   paid    : at least one invoice has been paid through Razorpay
//   pending : a Razorpay subscription exists but no payment has succeeded yet (checkout not finished,
//             card saved for the trial end, first charge failing, and so on)
//   manual  : the plan was set by an admin or an old manual grant. No payment was taken.
//   none    : no subscription and no payment
export type PaymentStatus = 'paid' | 'pending' | 'manual' | 'none';

export function paymentStatusFor(p: BillingFields | null | undefined): PaymentStatus {
  if (p?.last_paid_at) return 'paid';
  if (p?.payment_pending_ref || p?.razorpay_subscription_id) return 'pending';
  if (p?.subscription_status === 'active' || p?.subscription_source === 'admin') return 'manual';
  return 'none';
}

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  paid: 'Paid',
  pending: 'Payment pending',
  manual: 'Manual grant, no payment',
  none: 'Not paid',
};

export function fmt(d: Date): string {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}
