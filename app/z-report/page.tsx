"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, query, where, getDocs } from '@/lib/firebase';
import { Printer, MessageCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';

const dateKeyOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const todayKey = () => dateKeyOf(new Date().toISOString());
const money = (n: number) => `₹${(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function ZReportPage() {
  const { orders, cashDrawer, openingBalances, shiftLogs, userProfile } = useAppState();
  const [dateKey, setDateKey] = useState(todayKey());
  const [voids, setVoids] = useState<any[]>([]);
  const [returnsList, setReturnsList] = useState<any[]>([]);

  useEffect(() => {
    if (!userProfile?.uid) return;
    getDocs(query(collection(db, 'voids'), where('owner_id', '==', userProfile.uid)))
      .then((snap) => setVoids(snap.docs.map((d) => d.data())))
      .catch((e) => console.warn('Void load notice:', e));
    getDocs(query(collection(db, 'returns'), where('owner_id', '==', userProfile.uid)))
      .then((snap) => setReturnsList(snap.docs.map((d) => d.data())))
      .catch((e) => console.warn('Returns load notice:', e));
  }, [userProfile?.uid]);

  const report = useMemo(() => {
    const day = orders.filter((o) => !o.is_deleted && dateKeyOf(o.created_at) === dateKey);
    const sum = (f: (o: any) => number) => day.reduce((s, o) => s + (f(o) || 0), 0);

    const subtotal = sum((o) => o.items.reduce((s: number, i: any) => s + i.price * i.qty, 0));
    const gross = sum((o) => o.total);
    const discounts = sum((o) => o.discount);
    const extras = sum((o) => o.extra_charges || 0);
    const tips = sum((o) => o.tips || 0);
    const tax = sum((o) => o.tax);

    const byMethod: Record<string, number> = { cash: 0, upi: 0, card: 0, due: 0 };
    day.forEach((o) => {
      if (o.payments?.length) o.payments.forEach((p: any) => { byMethod[p.method] = (byMethod[p.method] || 0) + p.amount; });
      else byMethod[o.payment_method] = (byMethod[o.payment_method] || 0) + o.total;
    });

    const itemMap: Record<string, { qty: number; amount: number }> = {};
    day.forEach((o) => o.items.forEach((i: any) => {
      const k = i.item_name;
      itemMap[k] = itemMap[k] || { qty: 0, amount: 0 };
      itemMap[k].qty += i.qty;
      itemMap[k].amount += i.price * i.qty;
    }));
    const topItems = Object.entries(itemMap).sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);

    const opening = openingBalances[dateKey] || 0;
    const cashIn = cashDrawer.filter((e) => e.date && dateKeyOf(e.date) === dateKey && e.type === 'in').reduce((s, e) => s + e.amount, 0);
    const cashOut = cashDrawer.filter((e) => e.date && dateKeyOf(e.date) === dateKey && e.type === 'out').reduce((s, e) => s + e.amount, 0);
    const expectedCash = opening + cashIn - cashOut;

    const shifts = shiftLogs.filter((s) => s.date === dateKey);
    const dayVoids = voids.filter((v) => v.voided_at && dateKeyOf(v.voided_at) === dateKey);

    const alerts: { level: 'warn' | 'info'; text: string }[] = [];
    day.forEach((o) => {
      const base = o.items.reduce((s: number, i: any) => s + i.price * i.qty, 0);
      if (base > 0 && o.discount / base > 0.2) {
        alerts.push({ level: 'warn', text: `${o.order_number}: discount ${money(o.discount)} is over 20% of ${money(base)}.` });
      }
      if ((o.payment_method === 'due') && o.total >= 2000) {
        alerts.push({ level: 'info', text: `${o.order_number}: large credit bill of ${money(o.total)} for ${o.customer_name || 'a customer'}.` });
      }
    });
    if (dayVoids.length > 0) {
      const voidTotal = dayVoids.reduce((s, v) => s + (v.total || 0), 0);
      alerts.push({ level: 'warn', text: `${dayVoids.length} bill${dayVoids.length > 1 ? 's were' : ' was'} voided today, worth ${money(voidTotal)}.` });
    }
    shifts.forEach((s) => {
      if (s.difference && s.difference !== 0) {
        alerts.push({ level: 'warn', text: `Cash drawer ${s.difference > 0 ? 'over' : 'short'} by ${money(Math.abs(s.difference))} at shift close.` });
      }
    });

    const dayReturns = returnsList.filter((r) => r.created_at && dateKeyOf(r.created_at) === dateKey);
    const returnsTotal = dayReturns.reduce((s, r) => s + (r.total || 0), 0);
    return { returnsTotal, returnsCount: dayReturns.length, count: day.length, subtotal, gross, discounts, extras, tips, tax, byMethod, topItems, opening, cashIn, cashOut, expectedCash, shifts, dayVoids, alerts };
  }, [orders, cashDrawer, openingBalances, shiftLogs, voids, returnsList, dateKey]);

  const outlet = userProfile?.restaurant_name || 'Your outlet';
  const dateLabel = new Date(dateKey + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const whatsappText = [
    `*${outlet} — Day Summary (${dateLabel})*`,
    `Bills: ${report.count}`,
    `Gross sales: ${money(report.gross)}`,
    `Cash ${money(report.byMethod.cash)} · UPI ${money(report.byMethod.upi)} · Card ${money(report.byMethod.card)} · Khata ${money(report.byMethod.due)}`,
    `Discounts: ${money(report.discounts)}`,
    report.dayVoids.length ? `Voided bills: ${report.dayVoids.length}` : '',
    report.alerts.length ? `\nAlerts:\n${report.alerts.map((a) => `• ${a.text}`).join('\n')}` : '',
  ].filter(Boolean).join('\n');

  const card = 'rounded-2xl border border-gray-200 bg-white p-5';
  const label = 'text-[11px] font-bold uppercase tracking-wide text-gray-500';

  return (
    <div className="space-y-6 font-sans text-[#111827]">
      <div className="flex flex-col gap-4 border-b border-gray-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-xl font-bold">End-of-Day Z-Report</h1>
          <p className="text-xs text-gray-500">Sales, payments, cash and exceptions for one day, from your live POS data.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input type="date" value={dateKey} onChange={(e) => setDateKey(e.target.value)} className="rounded-xl border border-gray-300 px-3 py-2 text-sm" />
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"><Printer className="h-4 w-4" />Print</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white"><MessageCircle className="h-4 w-4" />Share summary</a>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className={card}><p className={label}>Bills</p><p className="mt-2 text-3xl font-black">{report.count}</p></div>
        <div className={card}><p className={label}>Gross sales</p><p className="mt-2 text-3xl font-black">{money(report.gross)}</p></div>
        <div className={card}><p className={label}>Discounts</p><p className="mt-2 text-3xl font-black">{money(report.discounts)}</p></div>
        <div className={card}><p className={label}>Tips &amp; extras</p><p className="mt-2 text-3xl font-black">{money(report.tips + report.extras)}</p></div>
        <div className={card}><p className={label}>Refunds</p><p className="mt-2 text-3xl font-black">{money(report.returnsTotal)}</p><p className="text-xs text-gray-500">{report.returnsCount} return{report.returnsCount === 1 ? '' : 's'} · net {money(report.gross - report.returnsTotal)}</p></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={card}>
          <p className={label}>Payments</p>
          <div className="mt-3 space-y-2 text-sm">
            {(['cash', 'upi', 'card', 'due'] as const).map((m) => (
              <div key={m} className="flex justify-between"><span className="capitalize">{m === 'due' ? 'Khata (credit)' : m}</span><span className="font-semibold">{money(report.byMethod[m])}</span></div>
            ))}
          </div>
        </div>
        <div className={card}>
          <p className={label}>Cash expected in drawer</p>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><span>Opening float</span><span>{money(report.opening)}</span></div>
            <div className="flex justify-between"><span>Cash in (manual)</span><span>{money(report.cashIn)}</span></div>
            <div className="flex justify-between"><span>Cash out</span><span>−{money(report.cashOut)}</span></div>
            <div className="flex justify-between border-t pt-2 font-bold"><span>Expected</span><span>{money(report.expectedCash)}</span></div>
          </div>
          {report.shifts.length > 0 && (
            <p className="mt-3 text-xs text-gray-500">Shift closed {report.shifts.length} time{report.shifts.length > 1 ? 's' : ''} today. Counted: {report.shifts.map((s) => money(s.actual_cash ?? 0)).join(', ')}.</p>
          )}
        </div>
      </div>

      <div className={card}>
        <p className={label}>Exceptions &amp; alerts</p>
        {report.alerts.length === 0 ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" />Nothing unusual for this day.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {report.alerts.map((a, i) => (
              <li key={i} className={`flex items-start gap-2 rounded-xl px-3 py-2 ${a.level === 'warn' ? 'bg-amber-50 text-amber-900' : 'bg-blue-50 text-blue-900'}`}>
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{a.text}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={card}>
          <p className={label}>Top items</p>
          {report.topItems.length === 0 ? <p className="mt-3 text-sm text-gray-500">No sales on this day.</p> : (
            <table className="mt-3 w-full text-sm">
              <tbody>
                {report.topItems.map(([name, v]) => (
                  <tr key={name} className="border-b border-gray-100"><td className="py-2">{name}</td><td className="py-2 text-right">{v.qty} sold</td><td className="py-2 text-right font-semibold">{money(v.amount)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className={card}>
          <p className={label}>Voided bills</p>
          {report.dayVoids.length === 0 ? <p className="mt-3 text-sm text-gray-500">No voids on this day.</p> : (
            <table className="mt-3 w-full text-sm">
              <tbody>
                {report.dayVoids.map((v, i) => (
                  <tr key={i} className="border-b border-gray-100"><td className="py-2">{v.order_number}</td><td className="py-2 text-right">{money(v.total)}</td><td className="py-2 text-right text-gray-500">{new Date(v.voided_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <p className="text-xs text-gray-400">Gross includes GST of {money(report.tax)} where applicable. Only bills not deleted are counted.</p>
    </div>
  );
}
