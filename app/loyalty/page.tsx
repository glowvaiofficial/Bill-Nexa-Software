"use client";

import React, { useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, doc, updateDoc } from '@/lib/firebase';
import { Award, Search } from 'lucide-react';

const money = (n: number) => `₹${(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function LoyaltyPage() {
  const { loyalty, userProfile, dataOwnerId, activeStaff } = useAppState();
  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';
  const [earn, setEarn] = useState(String(userProfile?.loyalty_earn_per_100 ?? 1));
  const [value, setValue] = useState(String(userProfile?.loyalty_value_per_point ?? 1));
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');

  const members = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...loyalty]
      .filter((m) => !s || m.phone.includes(s) || (m.name || '').toLowerCase().includes(s))
      .sort((a, b) => b.points - a.points);
  }, [loyalty, q]);

  const totalPoints = loyalty.reduce((s, m) => s + m.points, 0);

  const saveSettings = async () => {
    if (!dataOwnerId) return;
    const e = Number(earn), v = Number(value);
    if (!(e >= 0) || !(v >= 0)) { setMsg('Enter numbers of zero or more.'); return; }
    await updateDoc(doc(db, 'users', dataOwnerId), { loyalty_earn_per_100: e, loyalty_value_per_point: v });
    setMsg('Loyalty settings saved.');
    setTimeout(() => setMsg(''), 2500);
  };

  const field = 'rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">Loyalty Points</h1>
        <p className="text-xs text-gray-500">Customers are identified by their mobile number. They earn points on each bill and can use points to pay part of a later bill.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Members</p><p className="mt-2 text-3xl font-black">{loyalty.length}</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Points outstanding</p><p className="mt-2 text-3xl font-black">{totalPoints}</p><p className="text-xs text-gray-500">≈ {money(totalPoints * (userProfile?.loyalty_value_per_point ?? 1))} of future discount</p></div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5"><p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Earning rate</p><p className="mt-2 text-3xl font-black">{userProfile?.loyalty_earn_per_100 ?? 1}</p><p className="text-xs text-gray-500">points per ₹100 spent</p></div>
      </div>

      {canManage && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-gray-200 bg-white p-5">
          <div>
            <label className="text-[11px] text-gray-500">Points earned per ₹100</label>
            <input value={earn} onChange={(e) => setEarn(e.target.value)} inputMode="decimal" className={`${field} block w-40`} />
          </div>
          <div>
            <label className="text-[11px] text-gray-500">Value of one point (₹)</label>
            <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" className={`${field} block w-40`} />
          </div>
          <button type="button" onClick={saveSettings} className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white"><Award className="h-4 w-4" />Save settings</button>
          {msg && <p className="text-sm font-semibold text-emerald-700">{msg}</p>}
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Members</p>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or mobile" className={`${field} w-full pl-9`} />
          </div>
        </div>
        {members.length === 0 ? (
          <p className="text-sm text-gray-500">No members yet. A customer joins when a bill is paid with their 10-digit mobile number.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] uppercase text-gray-500">
              <tr><th className="py-2">Customer</th><th>Mobile</th><th className="text-right">Visits</th><th className="text-right">Spend</th><th className="text-right">Points</th></tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-t border-gray-100">
                  <td className="py-2 font-semibold">{m.name || '—'}</td>
                  <td className="font-mono">{m.phone}</td>
                  <td className="text-right">{m.visits}</td>
                  <td className="text-right">{money(m.lifetime_spend)}</td>
                  <td className="text-right font-bold">{m.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
