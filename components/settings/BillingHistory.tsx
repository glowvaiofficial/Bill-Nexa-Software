'use client';

import React, { useEffect, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, getDocs, query, where } from '@/lib/firebase';
import { fmt as fmtDate } from '@/lib/billingAccess';

// The owner's subscription history: each paid invoice (amount, invoice number, invoice link) and each
// subscription event. Rows are written by the Razorpay webhook; this section only reads them.

interface LedgerRow {
  id: string;
  type: string;
  status?: string | null;
  plan?: string | null;
  period_start?: string | null;
  period_end?: string | null;
  amount_paid?: number | null;
  currency?: string;
  invoice_number?: string | null;
  invoice_url?: string | null;
  event_at?: string | null;
  created_at?: string;
}

const EVENT_LABEL: Record<string, string> = {
  'invoice.paid': 'Payment received',
  'subscription.authenticated': 'Payment method saved',
  'subscription.activated': 'Subscription started',
  'subscription.charged': 'Renewal charged',
  'subscription.pending': 'Payment failed, retrying',
  'subscription.halted': 'Stopped after failed payments',
  'subscription.paused': 'Subscription paused',
  'subscription.resumed': 'Subscription resumed',
  'subscription.cancelled': 'Subscription cancelled',
  'subscription.completed': 'Subscription ended',
  'subscription.updated': 'Subscription updated',
};

const money = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '—');

export function BillingHistory() {
  const { userProfile } = useAppState();
  const uid = userProfile?.uid;
  const [rows, setRows] = useState<LedgerRow[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'billing_ledger'), where('owner_uid', '==', uid)));
        const list: LedgerRow[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LedgerRow, 'id'>) }));
        list.sort((a, b) => String(b.event_at || b.created_at || '').localeCompare(String(a.event_at || a.created_at || '')));
        if (!cancelled) setRows(list);
      } catch (err) {
        console.warn('Billing history load notice:', err);
        if (!cancelled) setError('Billing history could not be loaded. Try again in a moment.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
      <div>
        <h2 className="font-bold text-base text-[#111827]">Billing history</h2>
        <p className="text-xs text-gray-500">Every subscription payment and change, with its invoice.</p>
      </div>

      {error && <p className="text-xs font-bold text-red-700">{error}</p>}
      {!error && rows === null && <p className="text-xs text-gray-500">Loading…</p>}
      {rows && rows.length === 0 && (
        <p className="text-xs text-gray-500">No payments yet. Your history appears here after your first subscription payment.</p>
      )}

      {rows && rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-2 pr-4 font-bold">Date</th>
                <th className="py-2 pr-4 font-bold">Event</th>
                <th className="py-2 pr-4 font-bold">Amount</th>
                <th className="py-2 pr-4 font-bold">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 align-top">
                  <td className="py-2.5 pr-4 text-gray-700 whitespace-nowrap">{when(r.event_at || r.created_at)}</td>
                  <td className="py-2.5 pr-4 font-semibold text-[#111827]">
                    {EVENT_LABEL[r.type] || r.type}
                    {r.plan && <span className="block text-xs font-normal text-gray-700">{r.plan}</span>}
                    {r.period_start && r.period_end && (
                      <span className="block text-xs font-normal text-gray-700">
                        Covers {fmtDate(new Date(r.period_start))} to {fmtDate(new Date(r.period_end))}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-4 font-bold text-[#111827] whitespace-nowrap">
                    {typeof r.amount_paid === 'number' && r.amount_paid > 0 ? money(r.amount_paid) : '—'}
                  </td>
                  <td className="py-2.5 pr-4">
                    {r.invoice_url ? (
                      <a href={r.invoice_url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#2563EB] hover:underline">
                        {r.invoice_number || 'View invoice'}
                      </a>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
