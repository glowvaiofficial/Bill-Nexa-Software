'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { auth, db, collection, onSnapshot, query, where } from '@/lib/firebase';
import { useAppState } from '@/lib/store';
import { accessFor, fmt, paymentStatusFor, PAYMENT_LABEL, PaymentStatus } from '@/lib/billingAccess';
import { isAdminEmail } from '@/lib/adminAccess';
import { goToPayment, checkPaymentStatus, confirmReturnedPayment, openCheckout } from '@/lib/checkout';
import { missingOutletDetails } from '@/lib/outletProfile';
import { BillingHistory } from '@/components/settings/BillingHistory';

// The owner's Billing plan. Pay for 1, 3, 6 or 12 months in one payment. Cashfree sends the owner back
// here; the server confirms the payment and extends the paid period from its current end.

const OPTIONS = [
  { months: 1, label: '1 month', price: 499, note: 'Good for trying it out' },
  { months: 3, label: '3 months', price: 1497, note: 'Pay once for a quarter' },
  { months: 6, label: '6 months', price: 2994, note: 'Pay once for half a year' },
  { months: 12, label: '12 months', price: 4999, note: 'Best value: save ₹989 against monthly' },
] as const;

const BADGE: Record<PaymentStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  manual: 'bg-gray-100 text-gray-700 border-gray-300',
  none: 'bg-red-50 text-red-700 border-red-200',
};

const PAY_FLAG = 'vd_pay_started';
function startedHere(): boolean {
  try {
    return sessionStorage.getItem(PAY_FLAG) === '1';
  } catch {
    return false;
  }
}

const money = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function BillingPage() {
  const router = useRouter();
  const { userProfile, activeStaff } = useAppState();
  // Owner-role staff profiles are the owner: only a real staff login is managed by the owner.
  const billingStaff = !!activeStaff && activeStaff.role !== 'owner';
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [returning, setReturning] = useState(false);
  const [paidNow, setPaidNow] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const view = accessFor(userProfile, new Date());
  const payment = paymentStatusFor(userProfile);
  const missing = missingOutletDetails(userProfile);
  const pending = payment === 'pending';
  const isPaid = payment === 'paid';

  // Back from Cashfree: confirm the payment with the server, then take the owner into the software.
  useEffect(() => {
    if (billingStaff || !userProfile) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.get('ref')) return;
    const data: Record<string, string> = {};
    ['ref'].forEach((k) => {
      data[k] = params.get(k) || '';
    });
    window.history.replaceState(null, '', '/billing');
    setReturning(true);
    confirmReturnedPayment(data)
      .then((r) => {
        if (r.ok) {
          setPaidNow(true);
          setTimeout(() => router.replace('/dashboard'), 3000);
        } else {
          setError(r.error || 'The payment is not confirmed yet. Press "Check payment status" in a moment.');
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not confirm the payment.'))
      .finally(() => setReturning(false));
    // Runs once for the return page; userProfile is only needed to know the owner is signed in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billingStaff, !!userProfile]);

  // A payment was started in this tab. While it is pending, check Cashfree every 5 seconds until it shows up.
  useEffect(() => {
    if (!pending || billingStaff || !startedHere()) return;
    let stopped = false;
    const started = Date.now();
    const tick = async () => {
      if (stopped) return;
      try {
        const result = await checkPaymentStatus();
        if (result.paid_invoices > 0) return;
      } catch {
        // Try again on the next tick.
      }
      if (!stopped && Date.now() - started < 15 * 60_000) setTimeout(tick, 5000);
    };
    tick();
    return () => {
      stopped = true;
    };
  }, [pending, billingStaff]);

  // Paid after a payment started here: take the owner into the software.
  useEffect(() => {
    if (!isPaid) return;
    const fromHere = startedHere();
    try {
      sessionStorage.removeItem(PAY_FLAG);
    } catch {
      // Storage can be blocked; nothing to clear.
    }
    if (!fromHere) return;
    setPaidNow(true);
    const timer = setTimeout(() => router.replace('/dashboard'), 3000);
    return () => clearTimeout(timer);
  }, [isPaid, router]);

  // Every payment attempt of this outlet, live. Cashfree's status is the truth; the server records it.
  const [attempts, setAttempts] = useState<any[]>([]);
  const ownerUid = userProfile?.uid;
  useEffect(() => {
    if (!ownerUid || billingStaff) return;
    return onSnapshot(query(collection(db, 'billing_payments'), where('owner_uid', '==', ownerUid)), (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      rows.sort((a: any, b: any) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
      setAttempts(rows.slice(0, 10));
    }, (err) => console.warn('Payment attempts listener:', err));
  }, [ownerUid, billingStaff]);
  const openCount = attempts.filter((a) => a.status === 'created' || a.status === 'partial').length;

  // While any payment is open, check Cashfree every 10 seconds so the status here stays current.
  useEffect(() => {
    if (billingStaff || openCount === 0) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      if (stopped) return;
      checkPaymentStatus().catch(() => undefined).finally(() => {
        if (!stopped) timer = setTimeout(tick, 10_000);
      });
    };
    tick();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [openCount, billingStaff]);

  if (billingStaff) {
    return <p className="text-sm text-gray-700">The outlet owner manages the billing plan.</p>;
  }

  // Cancels a payment the owner started and has not paid. Cashfree's link is closed too, so it cannot be paid later.
  const cancelAttempt = async (referenceId: string) => {
    if (!window.confirm('Cancel this payment? Nothing will be charged.')) return;
    setError('');
    setNotice('');
    setCancelling(referenceId);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/billing/cancel-attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ reference_id: referenceId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not cancel the payment.');
      setNotice('Payment cancelled. Nothing was charged.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel the payment.');
    } finally {
      setCancelling(null);
    }
  };

  const pay = async (months: number, test = false) => {
    setError('');
    setNotice('');
    setBusy(test ? 'test' : String(months));
    try {
      sessionStorage.setItem(PAY_FLAG, '1');
      await goToPayment(months, test);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the payment.');
      setBusy(null);
    }
  };

  const check = async () => {
    setError('');
    setNotice('');
    setBusy('check');
    try {
      const result = await checkPaymentStatus();
      setNotice(
        result.paid_invoices > 0
          ? 'Payment received. Your plan is active.'
          : 'No successful payment yet. If you have just finished on Cashfree, give it a minute and check again.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check the payment right now.');
    } finally {
      setBusy(null);
    }
  };

  const paidUntil = view.periodEnd && (view.state === 'active' || view.state === 'grace') ? view.periodEnd : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-nx-ink">Billing plan</h1>
        <p className="text-sm text-gray-700">Pay for the months you need. Extra months are added to the end of your paid period.</p>
      </div>

      {missing.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-sm">
          <span className="font-bold text-amber-900">Finish your outlet details to pay: {missing.join(', ')}.</span>
          <Link href="/onboarding" className="rounded-xl bg-nx-blue px-4 py-2 text-xs font-bold text-white hover:bg-blue-700">Complete details</Link>
        </div>
      )}

      {paidNow && (
        <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
          Payment successful. Your plan is extended. Taking you to your POS now…
        </div>
      )}
      {returning && !paidNow && (
        <div className="rounded-2xl border-2 border-blue-300 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800">Confirming your payment…</div>
      )}
      {(error || notice) && (
        <div className={`rounded-2xl border-2 px-4 py-3 text-sm font-bold ${error ? 'border-red-400 bg-red-50 text-red-800' : 'border-emerald-400 bg-emerald-50 text-emerald-800'}`}>
          {error || notice}
        </div>
      )}

      {/* Current plan */}
      <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-700">Current plan</p>
            <h2 className="text-xl font-black text-nx-ink">{view.planName}</h2>
            <p className="mt-1 text-sm text-gray-700">{view.statusLine}</p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${BADGE[payment]}`}>{PAYMENT_LABEL[payment]}</span>
        </div>

        {paidUntil && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Paid until</p>
            <p className="text-2xl font-black text-emerald-900">{fmt(paidUntil)}</p>
            <p className="text-sm text-emerald-800">{view.daysLeft} {view.daysLeft === 1 ? 'day' : 'days'} left</p>
          </div>
        )}

        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <Row label="Trial started" value={view.trialStart ? fmt(view.trialStart) : 'Starts on your first sign-in'} />
          <Row label="Trial ends" value={view.trialEnd ? fmt(view.trialEnd) : '—'} />
          <Row label="Paid period started" value={view.periodStart ? fmt(view.periodStart) : '—'} />
          <Row label="Paid period ends" value={view.periodEnd ? fmt(view.periodEnd) : '—'} />
          <Row label="Last payment" value={userProfile?.last_paid_at ? fmt(new Date(userProfile.last_paid_at)) : 'No payment yet'} />
          <Row label="Total paid through Cashfree" value={money(userProfile?.paid_total_paise || 0)} />
        </dl>

        {pending && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4">
            <p className="text-sm font-bold text-amber-900">Your payment is in progress. Finish it on Cashfree, then come back here.</p>
            <button
              type="button"
              disabled={!!busy}
              onClick={check}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-900 hover:bg-gray-50 disabled:opacity-60 cursor-pointer"
            >
              {busy === 'check' ? 'Checking Cashfree…' : 'I have paid, check payment status'}
            </button>
          </div>
        )}
      </section>

      {attempts.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-black text-nx-ink">Your payment attempts</h2>
          <ul className="divide-y divide-gray-100">
            {attempts.map((a) => {
              const stamp = a.paid_at || a.created_at;
              const when = stamp ? new Date(stamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '';
              const amount = '₹' + ((a.amount || 0) / 100).toLocaleString('en-IN');
              const what = (a.months === 1 ? '1 month' : a.months + ' months') + ' · ' + amount;
              let line = '';
              let tone = 'text-gray-800';
              if (a.status === 'paid') { line = 'Paid ' + when; tone = 'text-emerald-800'; }
              else if (a.status === 'created' && a.attempts_failed > 0) { line = 'Your last attempt did not go through' + (a.last_failure_reason ? ': ' + a.last_failure_reason : '') + '. Try again.'; tone = 'text-red-700'; }
              else if (a.status === 'created') { line = 'Waiting for payment on Cashfree'; tone = 'text-amber-800'; }
              else if (a.status === 'partial') { line = 'Partly paid. The rest is still due.'; tone = 'text-blue-800'; }
              else if (a.status === 'expired') { line = 'Link expired. Choose the months again to pay.'; tone = 'text-gray-700'; }
              else if (a.status === 'cancelled') { line = 'Cancelled. Nothing was charged.'; tone = 'text-gray-700'; }
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-bold text-nx-ink">{what}</p>
                    <p className={'text-sm ' + tone}>{line}</p>
                  </div>
                  {(a.status === 'created' || a.status === 'partial') && a.payment_session_id && (
                    <button type="button" onClick={() => { openCheckout(a.payment_session_id).catch(() => undefined); }} className="rounded-xl bg-nx-blue px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 cursor-pointer">Continue to payment</button>
                  )}
                  {(a.status === 'created' || a.status === 'partial') && (
                    <button
                      type="button"
                      disabled={cancelling === a.id}
                      onClick={() => cancelAttempt(a.id)}
                      className="rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                    >
                      {cancelling === a.id ? 'Cancelling…' : 'Cancel this payment'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-gray-600">Checked with Cashfree automatically while a payment is open.</p>
        </section>
      )}

      {/* Pay for months */}
      <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-base font-black text-nx-ink">Pay for more months</h2>
          <p className="text-sm text-gray-700">One payment on Cashfree. You are sent back here once it is done, and then straight into the software.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {OPTIONS.map((o) => (
            <button
              key={o.months}
              type="button"
              disabled={!!busy || missing.length > 0}
              onClick={() => pay(o.months)}
              className="cursor-pointer rounded-xl border-2 border-nx-blue bg-white px-4 py-4 text-left hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="block text-xs font-bold uppercase tracking-wider text-nx-blue">{o.label}</span>
              <span className="block text-2xl font-black text-nx-ink">₹{o.price.toLocaleString('en-IN')}</span>
              <span className="mt-1 block text-xs text-gray-700">{o.note}</span>
              <span className="mt-3 block text-sm font-bold text-nx-blue">{busy === String(o.months) ? 'Opening Cashfree…' : 'Pay on Cashfree →'}</span>
            </button>
          ))}
        </div>
        {isAdminEmail(auth.currentUser?.email) && (
          <button
            type="button"
            disabled={!!busy || missing.length > 0}
            onClick={() => pay(1, true)}
            className="cursor-pointer rounded-xl border-2 border-dashed border-amber-500 bg-amber-50 px-4 py-3 text-left text-sm font-bold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === 'test' ? 'Opening Cashfree…' : 'Test payment: ₹1 (admin only, adds 1 month)'}
          </button>
        )}
      </section>

      <BillingHistory />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2">
      <dt className="text-xs font-bold uppercase tracking-wider text-gray-700">{label}</dt>
      <dd className="font-semibold text-nx-ink">{value}</dd>
    </div>
  );
}
