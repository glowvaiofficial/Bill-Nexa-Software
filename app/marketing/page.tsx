"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, doc, setDoc, updateDoc, deleteDoc } from '@/lib/firebase';
import { Tag, Plus, Trash2, PowerOff, Power } from 'lucide-react';

export default function MarketingPage() {
  const { coupons, dataOwnerId } = useAppState();
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'flat'>('percent');
  const [value, setValue] = useState('');
  const [minOrder, setMinOrder] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSaved('');
    const clean = code.trim().toUpperCase();
    if (!dataOwnerId) return;
    if (!/^[A-Z0-9]{3,16}$/.test(clean)) return setError('Code must be 3 to 16 letters or numbers.');
    if (coupons.some((c) => c.code === clean)) return setError('A coupon with this code already exists.');
    const v = Number(value);
    if (!(v > 0)) return setError('Enter a discount greater than zero.');
    if (type === 'percent' && v > 100) return setError('A percentage cannot be more than 100.');
    const id = `cpn-${Date.now()}`;
    await setDoc(doc(db, 'coupons', id), {
      owner_id: dataOwnerId,
      code: clean,
      type,
      value: v,
      min_order: Number(minOrder) || 0,
      valid_until: validUntil,
      max_uses: maxUses ? Number(maxUses) : null,
      uses: 0,
      active: true,
      created_at: new Date().toISOString(),
    });
    setSaved(`${clean} is live. Cashiers can apply it at the cart.`);
    setCode(''); setValue(''); setMinOrder(''); setValidUntil(''); setMaxUses('');
  };

  const toggle = (c: any) => updateDoc(doc(db, 'coupons', c.id), { active: !c.active });
  const remove = (c: any) => { if (confirm(`Delete ${c.code}?`)) deleteDoc(doc(db, 'coupons', c.id)); };

  const field = 'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="rounded-2xl border border-nx-blue/30 bg-nx-blue/5 p-5 space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-nx-blue">Your online ordering link</p>
        <p className="text-sm text-gray-700">Share this with customers. They can browse your menu and order for pick up or delivery.</p>
        <div className="flex flex-wrap items-center gap-3">
          <code className="rounded-lg bg-white px-3 py-2 text-xs break-all">{typeof window !== 'undefined' && dataOwnerId ? `${window.location.origin}/order/${dataOwnerId}` : 'Loading…'}</code>
          {dataOwnerId && <button type="button" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/order/${dataOwnerId}`)} className="rounded-lg bg-nx-blue px-3 py-2 text-xs font-bold text-white">Copy link</button>}
        </div>
      </div>

      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">Offers &amp; Coupons</h1>
        <p className="text-xs text-gray-500">Coupons you create here can be applied at the cart. Each bill that uses one is counted.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <form onSubmit={create} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">New coupon</p>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Code, e.g. WEEKEND15" className={field} />
          <div className="grid grid-cols-2 gap-3">
            <select value={type} onChange={(e) => setType(e.target.value as any)} className={field}>
              <option value="percent">% off</option>
              <option value="flat">₹ off</option>
            </select>
            <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" placeholder={type === 'percent' ? 'e.g. 15' : 'e.g. 50'} className={field} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input value={minOrder} onChange={(e) => setMinOrder(e.target.value)} inputMode="numeric" placeholder="Minimum bill ₹ (optional)" className={field} />
            <input value={maxUses} onChange={(e) => setMaxUses(e.target.value)} inputMode="numeric" placeholder="Max uses (optional)" className={field} />
          </div>
          <div>
            <label className="text-[11px] text-gray-500">Valid until (optional)</label>
            <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className={field} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {saved && <p className="text-sm text-emerald-700">{saved}</p>}
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Create coupon</button>
        </form>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Coupons ({coupons.length})</p>
          {coupons.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">No coupons yet. Create one on the left.</p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100">
              {coupons.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="flex items-center gap-2 font-body font-bold font-bold"><Tag className="h-4 w-4 text-nx-blue" />{c.code}</p>
                    <p className="text-xs text-gray-500">
                      {c.type === 'percent' ? `${c.value}% off` : `₹${c.value} off`}
                      {c.min_order ? ` · min ₹${c.min_order}` : ''}
                      {c.valid_until ? ` · until ${c.valid_until}` : ''}
                      {' · used '}{c.uses}{c.max_uses !== null ? ` of ${c.max_uses}` : ''}
                      {' · '}{c.active ? 'Active' : 'Paused'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => toggle(c)} className="rounded-lg p-2 text-gray-600 hover:bg-gray-100" title={c.active ? 'Pause' : 'Resume'}>{c.active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}</button>
                    <button type="button" onClick={() => remove(c)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
