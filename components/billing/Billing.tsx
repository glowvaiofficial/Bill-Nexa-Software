'use client';

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { accessFor, fmt, BillingView } from '@/lib/billingAccess';
import { goToRazorpayActivation, CheckoutPeriod } from '@/lib/checkout';
import { auth, signOut } from '@/lib/firebase';

// Plan display shared by the sidebar badge, the Settings plan card and the trial pop-up. Everything
// here reads the outlet's billing fields through accessFor(), so the three always agree.

const PRICES: Record<CheckoutPeriod, { label: string; price: string; note: string }> = {
  monthly: { label: 'Monthly', price: '₹499 / month', note: 'Billed every month' },
  yearly: { label: 'Yearly', price: '₹4,999 / year', note: 'Works out to ₹417 a month' },
};

function usePlan() {
  const { userProfile } = useAppState();
  return accessFor(userProfile, new Date());
}

// Small pill for the sidebar: "Free plan · 5 days left" or "Monthly plan · renews 12 Nov 2026".
export function PlanBadge() {
  const { userProfile, activeStaff } = useAppState();
  const view = usePlan();
  if (!userProfile || userProfile.is_super_admin) return null;
  const tone = view.state === 'active' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : view.state === 'grace' ? 'bg-amber-50 text-amber-800 border-amber-200' : view.state === 'locked' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-blue-50 text-[#1D4ED8] border-blue-200';
  const detail =
    view.state === 'trial'
      ? `${view.daysLeft} ${view.daysLeft === 1 ? 'day' : 'days'} left`
      : view.state === 'active' && view.periodEnd
        ? `renews ${fmt(view.periodEnd)}`
        : view.state === 'locked'
          ? 'Subscribe to continue'
          : '';
  return (
    <div className={`mx-4 mt-3 rounded-xl border px-3 py-2 text-[11px] font-bold ${tone}`} title={activeStaff ? 'Managed by the outlet owner' : undefined}>
      <span>{view.planName}</span>
      {detail && <span className="font-semibold"> · {detail}</span>}
    </div>
  );
}

// The Settings plan card: the plan, the trial and billing dates, and the buttons to subscribe.
export function PlanCard() {
  const { userProfile } = useAppState();
  const view = usePlan();
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  if (!userProfile || userProfile.is_super_admin) return null;

  const buy = (period: CheckoutPeriod) => {
    setError('');
    setPaying(true);
    goToRazorpayActivation(period).catch((err) => {
      setError(err instanceof Error ? err.message : 'Could not start the subscription.');
      setPaying(false);
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Your plan</p>
          <h2 className="font-bold text-xl text-[#111827]">{view.planName}</h2>
          <p className="text-xs text-gray-600 mt-1">{view.statusLine}</p>
        </div>
        {view.state === 'trial' && view.daysLeft !== null && (
          <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
            {view.daysLeft} {view.daysLeft === 1 ? 'day' : 'days'} left
          </span>
        )}
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <Row label="Trial started" value={view.trialStart ? fmt(view.trialStart) : 'Starts on your first sign-in'} />
        <Row label="Trial ends" value={view.trialEnd ? fmt(view.trialEnd) : '—'} />
        {view.state === 'active' || view.state === 'grace' ? (
          <>
            <Row label="Subscription started" value={view.subscriptionStart ? fmt(view.subscriptionStart) : view.periodStart ? fmt(view.periodStart) : '—'} />
            <Row label="Current period ends" value={view.periodEnd ? fmt(view.periodEnd) : '—'} />
          </>
        ) : null}
      </dl>

      {view.state !== 'active' && (
        <div className="space-y-3 border-t border-gray-100 pt-4">
          <p className="text-xs text-gray-600">
            {view.state === 'locked'
              ? 'Your free trial has ended, so the app is paused. Choose a plan to continue. Your data is kept safe.'
              : 'Subscribe now to keep the full system after your trial. Nothing is charged until the trial ends.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(Object.keys(PRICES) as CheckoutPeriod[]).map((p) => (
              <button
                key={p}
                type="button"
                disabled={paying}
                onClick={() => buy(p)}
                className="rounded-xl border-2 border-[#C8102E] bg-white px-4 py-3 text-left hover:bg-red-50 disabled:opacity-60 cursor-pointer"
              >
                <span className="block text-xs font-bold text-[#C8102E]">{PRICES[p].label}</span>
                <span className="block text-base font-black text-[#111827]">{PRICES[p].price}</span>
                <span className="block text-[11px] text-gray-500">{PRICES[p].note}</span>
              </button>
            ))}
          </div>
          {error && <p className="text-xs font-bold text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-2">
      <dt className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{label}</dt>
      <dd className="font-semibold text-[#111827]">{value}</dd>
    </div>
  );
}

// The pop-up that covers the whole workspace once the trial has ended and no plan is active. It cannot
// be closed; the owner can only subscribe or sign out. Staff see the same message without the buttons.
export function BillingGate({ staff }: { staff: boolean }) {
  const view: BillingView = usePlan();
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  const buy = (period: CheckoutPeriod) => {
    setError('');
    setPaying(true);
    goToRazorpayActivation(period).catch((err) => {
      setError(err instanceof Error ? err.message : 'Could not start the subscription.');
      setPaying(false);
    });
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="billing-gate-title" className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#F9FAFB]/95 backdrop-blur-sm p-5">
      <div className="w-full max-w-lg rounded-3xl border border-gray-200 bg-white p-8 shadow-xl space-y-6">
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#C8102E]">Subscription</p>
          <h1 id="billing-gate-title" className="text-2xl font-black text-[#111827]">
            {view.state === 'locked' && view.trialEnd && view.planName === 'Free trial ended' ? 'Your free trial has expired' : 'Your subscription is not active'}
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            {staff
              ? 'The outlet’s subscription has ended, so the system is paused. Ask the owner to renew it.'
              : 'Billing, kitchen, stock and reports are paused until you choose a plan. Everything you recorded is kept safe and comes back as soon as you subscribe.'}
          </p>
          {view.trialEnd && <p className="text-xs text-gray-500">Trial ended on {fmt(view.trialEnd)}.</p>}
        </div>

        {!staff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(Object.keys(PRICES) as CheckoutPeriod[]).map((p) => (
              <button
                key={p}
                type="button"
                disabled={paying}
                onClick={() => buy(p)}
                className="rounded-xl bg-[#C8102E] px-4 py-4 text-left text-white hover:bg-[#A50D26] disabled:opacity-60 cursor-pointer"
              >
                <span className="block text-xs font-bold uppercase tracking-wider text-white/80">{PRICES[p].label}</span>
                <span className="block text-lg font-black">{PRICES[p].price}</span>
              </button>
            ))}
          </div>
        )}

        {error && <p className="text-xs font-bold text-red-700">{error}</p>}


        <div className="flex items-center justify-between border-t border-gray-100 pt-4 text-xs">
          <span className="text-gray-500">Signed in as {auth.currentUser?.email || 'your account'}</span>
          <button type="button" onClick={async () => { await signOut(auth);
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload after sign-out intentionally clears app state
            window.location.href = '/login'; }} className="font-bold text-gray-700 hover:text-[#111827] cursor-pointer">Sign out</button>
        </div>
      </div>
    </div>
  );
}
