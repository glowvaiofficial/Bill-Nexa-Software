"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, auth, collection, query, where, onSnapshot } from '@/lib/firebase';
import { refundFor } from '@/lib/refund';
import { roleCan } from '@/lib/staffPermissions';
import type { Order, PaymentMethod } from '@/types';
import { Search, Undo2 } from 'lucide-react';

const money = (n: number) => `₹${(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

interface ReturnRecord {
  id: string;
  order_id: string;
  order_number: string;
  lines: { name: string; qty: number; amount: number; product_id?: string; item_index?: number }[];
  total: number;
  refund_method: string;
  reason: string;
  created_at: string;
  taken_by?: string;
}

export default function ReturnsPage() {
  const { orders, dataOwnerId, activeStaff, userProfile } = useAppState();
  const canRefund = !activeStaff || roleCan(userProfile?.role_permissions, activeStaff.role, 'process_refunds');
  const isOwnerSession = !activeStaff || activeStaff.role === 'owner';
  const [busy, setBusy] = useState(false);
  const [returns, setReturns] = useState<ReturnRecord[]>([]);
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<Order | null>(null);
  const [qtys, setQtys] = useState<Record<number, number>>({});
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>('cash');
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, 'returns'), where('owner_id', '==', dataOwnerId)),
      (s) => {
        const list: ReturnRecord[] = [];
        s.forEach((d) => list.push({ id: d.id, ...d.data() } as ReturnRecord));
        setReturns(list.sort((a, b) => b.created_at.localeCompare(a.created_at)));
      },
      (err) => console.warn('Returns sync notice:', err),
    );
    return () => unsub();
  }, [dataOwnerId]);

  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 3000); };

  // Quantity already returned per line of a bill, so a bill cannot be over-returned. Older returns only have the item name.
  const alreadyReturned = (order: Order) => {
    const done = order.items.map(() => 0);
    returns.filter((r) => r.order_id === order.id).forEach((r) => r.lines.forEach((l) => {
      const idx = Number.isInteger(l.item_index) ? (l.item_index as number) : order.items.findIndex((it, k) => it.item_name === l.name && done[k] < it.qty);
      if (idx >= 0 && idx < done.length) done[idx] += l.qty;
    }));
    return done;
  };

  const matches = useMemo(() => {
    const q = search.trim().replace('#', '').toLowerCase();
    if (!q) return [];
    return orders
      .filter((o) => !o.is_deleted && o.order_number.replace('#', '').toLowerCase().includes(q))
      .slice(0, 8);
  }, [orders, search]);

  // The ways this bill was paid. A refund goes back the same way (only the owner's own session may choose another).
  const paidWith = (o: Order): string[] => {
    if (o.payments && o.payments.length) return o.payments.map((p) => p.method);
    if (String(o.payment_method) === 'split') return ['cash', 'upi', 'card'];
    return [o.payment_method];
  };
  const isCreditBill = (o: Order) => o.payment_method === 'due' || o.is_credit === true;
  const methodAllowed = (o: Order, m: string) => (m === 'due' ? isCreditBill(o) : isOwnerSession || paidWith(o).includes(m));
  const pick = (o: Order) => {
    setChosen(o); setQtys({}); setReason(''); setSearch('');
    const first = paidWith(o)[0];
    setRefundMethod((first === 'due' ? 'due' : first || 'cash') as PaymentMethod);
  };

  const doneByLine = chosen ? alreadyReturned(chosen) : [];
  const picks = chosen ? chosen.items
    .map((it, idx) => ({ index: idx, qty: Math.min(qtys[idx] || 0, it.qty - (doneByLine[idx] || 0)) }))
    .filter((x) => x.qty > 0) : [];
  // The amount is what the customer actually paid for those items (their share of any discount and GST), not list price.
  const refund = chosen ? refundFor({ items: chosen.items, discount: chosen.discount, tax: chosen.tax }, picks) : null;
  const refundTotal = refund?.total ?? 0;

  const submit = async () => {
    if (!chosen || !dataOwnerId || busy) return;
    if (!canRefund) return flash(false, 'Your role cannot process refunds.');
    if (picks.length === 0) return flash(false, 'Choose at least one item and quantity to return.');
    if (!reason.trim()) return flash(false, 'Enter a reason for the return.');
    setBusy(true);
    try {
      // The server works out the amount again, checks the role and the limits, and records everything in one step.
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ order_id: chosen.id, picks, refund_method: refundMethod, reason: reason.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return flash(false, data.error || 'The refund was not recorded. Try again.');
      flash(true, `Refund of ${money(data.total ?? refundTotal)} recorded.`);
      setChosen(null);
      setQtys({});
      setReason('');
    } catch {
      flash(false, 'Could not reach the server. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const field = 'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">Returns &amp; Refunds</h1>
        <p className="text-xs text-gray-500">Find a bill by its number, choose what is coming back, and record the refund. Retail stock is restored and cash refunds are taken from the drawer.</p>
      </div>

      {!canRefund && <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800">Your role cannot process refunds. Ask a manager or the owner.</p>}
      {msg && <p className={`rounded-xl px-4 py-2 text-sm font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Find the bill</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Bill number, e.g. 1234" className={`${field} pl-9`} />
          </div>
          {matches.length > 0 && (
            <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {matches.map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => pick(o)} className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-gray-50">
                    <span className="font-semibold">{o.order_number}</span>
                    <span className="text-gray-500">{money(o.total)} · {new Date(o.created_at).toLocaleDateString('en-IN')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {chosen && (
            <div className="space-y-3 rounded-xl bg-gray-50 p-4">
              <p className="font-semibold">{chosen.order_number} · {money(chosen.total)}</p>
              <table className="w-full text-sm">
                <thead className="text-left text-[11px] uppercase text-gray-500">
                  <tr><th className="py-1">Item</th><th className="text-right">Bought</th><th className="text-right">Returned</th><th className="text-right">Return now</th></tr>
                </thead>
                <tbody>
                  {chosen.items.map((it, idx) => {
                    const done = doneByLine[idx] || 0;
                    const left = it.qty - done;
                    return (
                      <tr key={idx} className="border-t border-gray-200">
                        <td className="py-2">{it.item_name}</td>
                        <td className="text-right">{it.qty}</td>
                        <td className="text-right">{done}</td>
                        <td className="text-right">
                          <input
                            type="number" min={0} max={left} step={1} disabled={left <= 0}
                            value={qtys[idx] || ''}
                            onChange={(e) => setQtys({ ...qtys, [idx]: Math.max(0, Math.min(left, Math.floor(Number(e.target.value) || 0))) })}
                            className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-right disabled:bg-gray-100"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="grid grid-cols-2 gap-3">
                <select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value as PaymentMethod)} className={field}>
                  {methodAllowed(chosen, 'cash') && <option value="cash">Refund in cash</option>}
                  {methodAllowed(chosen, 'upi') && <option value="upi">Refund to UPI</option>}
                  {methodAllowed(chosen, 'card') && <option value="card">Refund to card</option>}
                  {methodAllowed(chosen, 'due') && <option value="due">Reduce khata dues</option>}
                </select>
                <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" className={field} />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">Refund: {money(refundTotal)}</p>
                <button type="button" onClick={submit} disabled={busy || !canRefund || picks.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Undo2 className="h-4 w-4" />{busy ? 'Recording…' : 'Record return'}</button>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Recent returns</p>
          {returns.length === 0 ? <p className="mt-4 text-sm text-gray-500">No returns yet.</p> : (
            <ul className="mt-3 divide-y divide-gray-100">
              {returns.slice(0, 30).map((r) => (
                <li key={r.id} className="py-3 text-sm">
                  <div className="flex justify-between"><span className="font-semibold">{r.order_number}</span><span className="font-bold">{money(r.total)}</span></div>
                  <p className="text-xs text-gray-500">{r.lines.map((l) => `${l.name} ×${l.qty}`).join(', ')} · {r.refund_method} · {r.reason}</p>
                  <p className="text-[11px] text-gray-400">{new Date(r.created_at).toLocaleString('en-IN')}{r.taken_by ? ` · ${r.taken_by}` : ''}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
