'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAppState } from '@/lib/store';
import { db, collection, onSnapshot, query, where, doc, updateDoc } from '@/lib/firebase';
import { whatsappLink } from '@/lib/alertSettings';
import { runExceptionChecks, staffPerformance, ExDay, Exception } from '@/lib/exceptionEngine';
import { AUDIT_ACTION_LABEL } from '@/components/theft/AuditLogTable';
import { StockCountCard } from '@/components/theft/StockCountCard';

// Owner-only dashboard. Every number comes from records the server wrote, or from the orders and shift records the
// app already keeps. The exception checks run here, in the browser, when the owner opens the page.

interface AuditRow {
  id: string;
  staff_name: string;
  staff_role: string;
  action_type: string;
  action_details: Record<string, unknown>;
  order_id: string | null;
  amount: number | null;
  approved_by: { name: string; role: string } | null;
  timestamp: string;
  flagged: boolean;
  flag_reason: string;
}

interface AlertRow {
  id: string;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  staff_name: string;
  details: string;
  amount: number | null;
  order_id: string | null;
  timestamp: string;
  is_read: boolean;
}

const SEVERITY_BADGE: Record<string, string> = {
  critical: 'bg-red-600 text-white',
  high: 'bg-red-100 text-red-800 border border-red-300',
  medium: 'bg-amber-100 text-amber-900 border border-amber-300',
  low: 'bg-gray-100 text-gray-800 border border-gray-300',
};

const money = (n: number | null | undefined) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const dayOffset = (offsetDays: number) => {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

export default function TheftControlPage() {
  const { activeStaff, dataOwnerId, userProfile, orders, shiftLogs } = useAppState();
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [error, setError] = useState('');
  const [checkedAt, setCheckedAt] = useState(() => Date.now());
  const [openStaff, setOpenStaff] = useState<string | null>(null);

  const isOwner = !activeStaff || activeStaff.role === 'owner';

  useEffect(() => {
    if (!dataOwnerId || !isOwner) return;
    const u1 = onSnapshot(
      query(collection(db, 'audit_logs'), where('owner_id', '==', dataOwnerId)),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditRow, 'id'>) }));
        rows.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
        setLogs(rows.slice(0, 2000));
      },
      () => setError('The audit log could not be loaded. Check that you are signed in as the owner.'),
    );
    const u2 = onSnapshot(
      query(collection(db, 'theft_alerts'), where('owner_id', '==', dataOwnerId)),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AlertRow, 'id'>) }));
        rows.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));
        setAlerts(rows.slice(0, 200));
      },
      (err) => setError(err.code === 'permission-denied' ? 'Theft alerts open only when the owner signs in with Google. A PIN sign-in cannot see them.' : 'Alerts could not be loaded. Check your connection and refresh.'),
    );
    return () => {
      u1();
      u2();
    };
  }, [dataOwnerId, isOwner]);

  const today = dayOffset(0);
  const yesterday = dayOffset(-1);

  const todaysLogs = useMemo(() => logs.filter((l) => dayKey(l.timestamp) === today), [logs, today]);
  const yesterdaysLogs = useMemo(() => logs.filter((l) => dayKey(l.timestamp) === yesterday), [logs, yesterday]);
  const voidsToday = todaysLogs.filter((l) => l.action_type === 'order_voided');
  const voidsYesterday = yesterdaysLogs.filter((l) => l.action_type === 'order_voided').length;
  const discountsToday = todaysLogs.filter((l) => l.action_type === 'discount_applied');
  const discountTotal = discountsToday.reduce((s, l) => s + (Number(l.amount) || 0), 0);
  const unread = alerts.filter((a) => !a.is_read);

  const todaysOrders = useMemo(
    () => orders.filter((o) => !o.is_deleted && dayKey(o.created_at) === today),
    [orders, today],
  );

  // Cash share of sales over the previous week (the usual ratio), needs some history before it is used.
  const historicalCashRatio = useMemo(() => {
    const week = orders.filter((o) => !o.is_deleted && dayKey(o.created_at) !== today && Date.now() - new Date(o.created_at).getTime() < 7 * 86_400_000);
    if (week.length < 10) return null;
    const total = week.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const cash = week.filter((o) => o.payment_method === 'cash').reduce((s, o) => s + (Number(o.total) || 0), 0);
    return total > 0 ? cash / total : null;
  }, [orders, today]);

  const day: ExDay = useMemo(() => ({
    orders: todaysOrders.map((o) => ({
      staff: String(o.billed_by_name || o.taken_by || 'Owner'),
      total: Number(o.total) || 0,
      payment: String(o.payment_method || ''),
      at: o.created_at,
    })),
    voids: voidsToday.map((v) => ({ staff: v.staff_name || 'Unknown', amount: Number(v.amount) || 0, at: v.timestamp })),
    discounts: discountsToday.map((d) => ({ staff: d.staff_name || 'Unknown', amount: Number(d.amount) || 0, at: d.timestamp })),
    refunds: [],
    historicalCashRatio,
  }), [todaysOrders, voidsToday, discountsToday, historicalCashRatio]);

  const exceptions: Exception[] = useMemo(() => runExceptionChecks(day), [day]);
  const performance = useMemo(() => staffPerformance(day), [day]);
  const flaggedStaff = new Set(exceptions.filter((e) => e.staff).map((e) => e.staff as string));

  const lastShiftToday = shiftLogs.find((s) => s.date === today);
  const diff = lastShiftToday?.difference ?? null;

  const markRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'theft_alerts', id), { is_read: true });
    } catch {
      setError('The alert could not be marked as read.');
    }
  };

  const refresh = () => setCheckedAt(Date.now());
  const minutesAgo = Math.max(0, Math.round((Date.now() - checkedAt) / 60_000));
  const ownerPhone = String(userProfile?.phone || '');

  if (!isOwner) {
    return <p className="text-sm font-semibold text-gray-800">Theft control is for the outlet owner only.</p>;
  }

  const card = 'rounded-2xl border p-5';

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-nx-ink">Theft Control Center</h1>
          <p className="text-sm font-semibold text-gray-800">
            Last checked: {minutesAgo === 0 ? 'just now' : `${minutesAgo} min ago`}
          </p>
        </div>
        <button type="button" onClick={refresh} className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">
          ↻ Refresh
        </button>
      </div>

      {error && <div role="alert" className="rounded-xl border-2 border-red-400 bg-red-50 px-4 py-3 text-sm font-bold text-red-800">{error}</div>}

      {unread.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-red-400 bg-red-50 px-4 py-3">
          <p className="text-sm font-black text-red-800">⚠️ {unread.length} unread security alert{unread.length === 1 ? '' : 's'}</p>
          <a href="#alerts" className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700">View alerts</a>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${card} border-gray-200 bg-white`}>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-700">Bills voided today</p>
          <p className={`text-3xl font-black ${voidsToday.length >= 3 ? 'text-red-600' : 'text-nx-ink'}`}>{voidsToday.length}</p>
          <p className="text-xs font-semibold text-gray-700">
            {voidsToday.length === voidsYesterday ? 'Same as yesterday' : voidsToday.length > voidsYesterday ? `▲ ${voidsToday.length - voidsYesterday} more than yesterday` : `▼ ${voidsYesterday - voidsToday.length} fewer than yesterday`}
          </p>
        </div>
        <div className={`${card} border-gray-200 bg-white`}>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-700">Discounts today</p>
          <p className="text-3xl font-black text-nx-ink">{money(discountTotal)}</p>
          <p className="text-xs font-semibold text-gray-700">{discountsToday.length} {discountsToday.length === 1 ? 'transaction' : 'transactions'}</p>
        </div>
        <div className={`${card} ${diff === null ? 'border-gray-200 bg-white' : diff < 0 ? 'border-red-200 bg-red-50' : 'border-emerald-200 bg-emerald-50'}`}>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-700">Cash difference</p>
          {diff === null ? (
            <p className="text-lg font-black text-gray-700">No shift closed today</p>
          ) : diff === 0 ? (
            <p className="text-3xl font-black text-emerald-700">EXACT ✅</p>
          ) : diff < 0 ? (
            <p className="text-3xl font-black text-red-700">SHORT {money(Math.abs(diff))}</p>
          ) : (
            <p className="text-3xl font-black text-blue-700">OVER {money(diff)}</p>
          )}
          <p className="text-xs font-semibold text-gray-700">At last shift close</p>
        </div>
        <div className={`${card} border-amber-200 bg-amber-50`}>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-900">Exceptions found</p>
          <p className="text-3xl font-black text-amber-900">{exceptions.length}</p>
          <a href="#exceptions" className="text-xs font-bold text-amber-900 underline">View details →</a>
        </div>
      </div>

      <section id="alerts" className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-nx-ink">Recent alerts</h2>
          <Link href="/staff-access?tab=audit" className="text-xs font-bold text-nx-blue hover:underline">View all →</Link>
        </div>
        {alerts.length === 0 && <p className="text-sm font-semibold text-gray-700">No alerts yet.</p>}
        <ul className="divide-y divide-gray-100">
          {alerts.slice(0, 5).map((a) => (
            <li key={a.id} className={`flex flex-wrap items-start justify-between gap-3 py-3 pl-3 ${a.is_read ? 'border-l-4 border-l-gray-200 opacity-70' : 'border-l-4 border-l-blue-500'}`}>
              <div className="space-y-1">
                <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-black uppercase ${SEVERITY_BADGE[a.severity] || SEVERITY_BADGE.low}`}>{a.severity}</span>
                <p className="text-sm font-bold text-nx-ink">{a.details}</p>
                <p className="text-xs font-semibold text-gray-700">
                  {a.staff_name ? `${a.staff_name} · ` : ''}{when(a.timestamp)}{a.amount !== null ? ` · ${money(a.amount)}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsappLink(ownerPhone, `${a.severity.toUpperCase()} · ${a.details}${a.amount !== null ? ` · ₹${a.amount}` : ''}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  Send on WhatsApp
                </a>
                {!a.is_read && (
                  <button type="button" onClick={() => markRead(a.id)} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">Mark read</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="exceptions" className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-base font-black text-nx-ink">Exception report (today)</h2>
        {exceptions.length === 0 && <p className="text-sm font-semibold text-gray-700">Nothing unusual found today.</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {exceptions.map((e, i) => (
            <div key={`${e.type}-${i}`} className="space-y-2 rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className={`rounded-md px-2 py-0.5 text-xs font-black uppercase ${SEVERITY_BADGE[e.severity]}`}>{e.severity}</span>
                {e.amount !== null && <span className="text-xs font-bold text-gray-800">At risk: {money(e.amount)}</span>}
              </div>
              <p className="text-sm font-semibold text-gray-900">{e.message}</p>
              <p className="text-xs font-semibold text-gray-700">Staff involved: {e.staff || 'Not tied to one person'}</p>
              <Link href="/staff-access?tab=audit" className="inline-block rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-50">Investigate →</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-base font-black text-nx-ink">Staff today</h2>
        {performance.length === 0 && <p className="text-sm font-semibold text-gray-700">No bills or actions today yet.</p>}
        {performance.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-gray-700">
                <tr className="border-b border-gray-200">
                  <th className="py-2 pr-3">Name</th><th className="py-2 pr-3 text-right">Bills</th><th className="py-2 pr-3 text-right">Voids</th>
                  <th className="py-2 pr-3 text-right">Discounts</th><th className="py-2 pr-3 text-right">Cash collected</th><th className="py-2">Flag</th>
                </tr>
              </thead>
              <tbody>
                {performance.map((p) => {
                  const flagged = flaggedStaff.has(p.staff);
                  const rows = todaysLogs.filter((l) => l.staff_name === p.staff);
                  return (
                    <React.Fragment key={p.staff}>
                      <tr onClick={() => setOpenStaff(openStaff === p.staff ? null : p.staff)} className={`cursor-pointer border-b border-gray-100 ${flagged ? 'bg-amber-50' : 'hover:bg-gray-50'}`}>
                        <td className="py-2 pr-3 font-bold text-gray-900">{p.staff}</td>
                        <td className="py-2 pr-3 text-right text-gray-900">{p.orders}</td>
                        <td className="py-2 pr-3 text-right text-gray-900">{p.voids}</td>
                        <td className="py-2 pr-3 text-right text-gray-900">{money(p.discounts)}</td>
                        <td className="py-2 pr-3 text-right font-semibold text-gray-900">{money(p.cash)}</td>
                        <td className="py-2 text-xs font-bold text-amber-900">{flagged ? '⚠️ Flagged' : '✅'}</td>
                      </tr>
                      {openStaff === p.staff && (
                        <tr className="bg-gray-50">
                          <td colSpan={6} className="px-3 py-2">
                            {rows.length === 0 ? <p className="text-xs text-gray-700">No recorded actions today.</p> : (
                              <ul className="space-y-1 text-xs text-gray-800">
                                {rows.slice(0, 30).map((r) => (
                                  <li key={r.id}>{when(r.timestamp)} · {AUDIT_ACTION_LABEL[r.action_type] || r.action_type}{r.amount !== null ? ` · ${money(r.amount)}` : ''}</li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <StockCountCard />

      <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-base font-black text-nx-ink">Quick actions</h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/staff-access?tab=audit" className="rounded-xl bg-nx-blue px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">📋 View full audit log</Link>
          <Link href="/staff-access" className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-800 hover:bg-gray-50">👥 Manage staff &amp; PINs</Link>
          <Link href="/staff-access?tab=alerts" className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-800 hover:bg-gray-50">⚙️ Configure alerts</Link>
        </div>
      </section>
    </div>
  );
}
