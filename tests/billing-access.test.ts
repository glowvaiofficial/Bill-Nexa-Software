import { describe, it, expect } from 'vitest';
import { accessFor } from '@/lib/billingAccess';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-10-17T10:00:00.000Z');
const inDays = (n: number) => new Date(now.getTime() + n * DAY).toISOString();

describe('free trial', () => {
  it('shows the free plan and the days left while the trial runs', () => {
    const v = accessFor({ subscription_status: 'trial', trial_started_at: inDays(-4), trial_ends_at: inDays(3) }, now);
    expect(v.state).toBe('trial');
    expect(v.planName).toBe('Free plan');
    expect(v.daysLeft).toBe(3);
    expect(v.statusLine).toContain('3 days left');
  });

  it('counts a fresh trial as the full 7 days', () => {
    const v = accessFor({ subscription_status: 'trial', trial_started_at: inDays(0), trial_ends_at: inDays(7) }, now);
    expect(v.daysLeft).toBe(7);
  });

  it('locks the moment the trial end passes', () => {
    const v = accessFor({ subscription_status: 'trial', trial_started_at: inDays(-7), trial_ends_at: inDays(-0.01) }, now);
    expect(v.state).toBe('locked');
    expect(v.planName).toBe('Free trial ended');
  });

  it('treats a missing subscription status as a trial', () => {
    expect(accessFor({ trial_ends_at: inDays(2) }, now).state).toBe('trial');
    expect(accessFor({ trial_ends_at: inDays(-2) }, now).state).toBe('locked');
  });

  it('keeps the app open for a trial that has no end date yet', () => {
    const v = accessFor({ subscription_status: 'trial' }, now);
    expect(v.state).toBe('trial');
    expect(v.daysLeft).toBeNull();
  });
});

describe('paid subscription', () => {
  it('shows the monthly plan, its start and its renewal date', () => {
    const v = accessFor({
      subscription_status: 'active',
      razorpay_plan: 'monthly',
      subscription_start_at: inDays(-10),
      subscription_current_start: inDays(-3),
      subscription_current_end: inDays(27),
    }, now);
    expect(v.state).toBe('active');
    expect(v.planName).toBe('Monthly plan');
    expect(v.periodEnd).not.toBeNull();
    expect(v.statusLine).toMatch(/^Renews /);
    expect(v.subscriptionStart).not.toBeNull();
  });

  it('shows the yearly plan', () => {
    expect(accessFor({ subscription_status: 'active', razorpay_plan: 'yearly' }, now).planName).toBe('Yearly plan');
  });

  it('keeps access open with a warning while a renewal payment is retried', () => {
    const v = accessFor({ subscription_status: 'past_due', razorpay_plan: 'monthly' }, now);
    expect(v.state).toBe('grace');
  });

  it('locks a stopped, paused, cancelled or ended subscription', () => {
    expect(accessFor({ subscription_status: 'halted' }, now).state).toBe('locked');
    expect(accessFor({ subscription_status: 'paused' }, now).state).toBe('locked');
    expect(accessFor({ subscription_status: 'cancelled' }, now).state).toBe('locked');
    expect(accessFor({ subscription_status: 'expired' }, now).state).toBe('locked');
  });

  it('an admin lock ends the trial even if it had days left', () => {
    expect(accessFor({ subscription_status: 'expired', trial_ends_at: inDays(5) }, now).state).toBe('locked');
  });
});
