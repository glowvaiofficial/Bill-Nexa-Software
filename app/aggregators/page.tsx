"use client";

import React, { useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, query, where, getDocs, doc, setDoc } from '@/lib/firebase';
import { Plus, Trash2 } from 'lucide-react';

const PLATFORMS = ['Zomato', 'Swiggy', 'Other'];
const money = (n: number) => `₹${(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

type Line = { menu_item_id: string; name: string; qty: number; price: number };

export default function AggregatorsPage() {
  const { menuItems, orders, dataOwnerId, activeStaff } = useAppState();
  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';

  const [platform, setPlatform] = useState('Zomato');
  const [externalId, setExternalId] = useState('');
  const [customer, setCustomer] = useState('');
  const [pick, setPick] = useState('');
  const [qty, setQty] = useState('1');
  const [lines, setLines] = useState<Line[]>([]);
  const [commission, setCommission] = useState('25');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 3500); };

  const aggOrders = useMemo(() => orders.filter((o) => o.source === 'aggregator' && !o.is_deleted), [orders]);
  const today = new Date().toLocaleDateString('en-CA');
  const todays = aggOrders.filter((o) => new Date(o.created_at).toLocaleDateString('en-CA') === today);

  const summary = PLATFORMS.map((p) => {
    const list = todays.filter((o) => o.platform === p);
    const gross = list.reduce((s, o) => s + o.total, 0);
    const fee = list.reduce((s, o) => s + o.total * ((o.commission_pct || 0) / 100), 0);
    return { p, count: list.length, gross, fee, net: gross - fee };
  });

  const addLine = () => {
    const item = menuItems.find((m) => m.id === pick);
    const q = Number(qty);
    if (!item) return flash(false, 'Choose a dish.');
    if (!(q > 0)) return flash(false, 'Quantity must be at least 1.');
    setLines([...lines, { menu_item_id: item.id, name: item.name, qty: q, price: item.price }]);
    setPick(''); setQty('1');
  };

  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dataOwnerId || !canManage) return;
    const ext = externalId.trim();
    if (!ext) return flash(false, 'Enter the platform order ID exactly as shown on the app.');
    if (lines.length === 0) return flash(false, 'Add the dishes from the order.');
    setBusy(true);
    try {
      const id = `agg-${platform.toLowerCase()}-${ext}`;
      // Duplicate protection: the same platform order cannot be entered twice.
      const dupe = await getDocs(query(collection(db, 'orders'), where('owner_id', '==', dataOwnerId), where('external_id', '==', ext)));
      if (!dupe.empty) return flash(false, `${platform} order ${ext} is already in your orders.`);

      const number = `#${platform.slice(0, 2).toUpperCase()}-${ext.slice(-5).toUpperCase()}`;
      const created = new Date().toISOString();
      const pct = Math.max(0, Math.min(100, Number(commission) || 0));
      await setDoc(doc(db, 'orders', id), {
        id,
        owner_id: dataOwnerId,
        order_number: number,
        type: 'delivery',
        status: 'pending',
        source: 'aggregator',
        platform,
        external_id: ext,
        commission_pct: pct,
        payment_method: 'upi',
        payment_details: `${platform} prepaid`,
        total,
        tax: 0,
        discount: 0,
        items: lines.map((l, i) => ({ id: `oi-${id}-${i}`, menu_item_id: l.menu_item_id, item_name: l.name, qty: l.qty, price: l.price, variant: 'full' })),
        customer_name: customer.trim() || `${platform} customer`,
        customer_phone: '',
        special_request: note.trim(),
        created_at: created,
      });
      await setDoc(doc(db, 'kitchen_tickets', `kt-${id}`), {
        owner_id: dataOwnerId,
        order_id: id,
        order_number: number,
        table_number: null,
        order_type: `${platform} delivery`,
        items: lines.map((l) => ({ name: l.name, qty: l.qty, variant: 'full' })),
        notes: note.trim(),
        status: 'new',
        source: 'pos',
        created_at: created,
      });
      flash(true, `${platform} order ${ext} recorded.`);
      setExternalId(''); setCustomer(''); setLines([]); setNote('');
    } catch (err) {
      console.error(err);
      flash(false, 'Could not save the order. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const field = 'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">Zomato &amp; Swiggy Orders</h1>
        <p className="text-xs text-gray-500">Enter each platform order here. It goes to Ongoing Orders and the kitchen, and today&rsquo;s earnings are shown after the platform&rsquo;s commission.</p>
      </div>

      {msg && <p className={`rounded-xl px-4 py-2 text-sm font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      <div className="grid gap-4 md:grid-cols-3">
        {summary.map((s) => (
          <div key={s.p} className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">{s.p} today</p>
            <p className="mt-2 text-2xl font-black">{money(s.net)} <span className="text-sm font-semibold text-gray-500">net</span></p>
            <p className="text-xs text-gray-500">{s.count} order{s.count === 1 ? '' : 's'} · {money(s.gross)} gross · {money(s.fee)} commission</p>
          </div>
        ))}
      </div>

      {canManage ? (
        <form onSubmit={save} className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Platform order</p>
            <div className="grid grid-cols-2 gap-3">
              <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={field}>
                {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
              </select>
              <input value={externalId} onChange={(e) => setExternalId(e.target.value.trim())} placeholder="Platform order ID" className={field} />
              <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Customer name (optional)" className={field} />
              <input value={commission} onChange={(e) => setCommission(e.target.value)} inputMode="decimal" placeholder="Commission %" className={field} />
            </div>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the kitchen (optional)" className={field} />
          </div>

          <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Dishes in the order</p>
            <div className="grid grid-cols-[1.6fr_0.6fr_auto] gap-2">
              <select value={pick} onChange={(e) => setPick(e.target.value)} className={field}>
                <option value="">Dish</option>
                {menuItems.map((m) => <option key={m.id} value={m.id}>{m.name} · {money(m.price)}</option>)}
              </select>
              <input value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className={field} />
              <button type="button" onClick={addLine} className="rounded-xl bg-gray-200 px-3 text-sm font-bold"><Plus className="h-4 w-4" /></button>
            </div>
            {lines.length > 0 && (
              <table className="w-full text-sm">
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className="border-b border-gray-100">
                      <td className="py-1.5">{l.name}</td>
                      <td className="py-1.5 text-right">{l.qty} × {money(l.price)}</td>
                      <td className="py-1.5 text-right font-semibold">{money(l.qty * l.price)}</td>
                      <td><button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="ml-2 text-red-600"><Trash2 className="h-3.5 w-3.5" /></button></td>
                    </tr>
                  ))}
                  <tr><td colSpan={2} className="py-2 font-bold">Order total</td><td className="py-2 text-right font-bold">{money(total)}</td><td /></tr>
                </tbody>
              </table>
            )}
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">Record order</button>
          </div>
        </form>
      ) : (
        <p className="rounded-2xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">Only the owner or a manager records platform orders.</p>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Recent platform orders</p>
        {aggOrders.length === 0 ? <p className="mt-4 text-sm text-gray-500">None yet.</p> : (
          <table className="mt-3 w-full text-sm">
            <tbody>
              {aggOrders.slice(0, 25).map((o) => (
                <tr key={o.id} className="border-t border-gray-100">
                  <td className="py-2 font-semibold">{o.platform}</td>
                  <td className="font-mono text-xs">{o.external_id}</td>
                  <td>{new Date(o.created_at).toLocaleString('en-IN')}</td>
                  <td className="text-right">{money(o.total)}</td>
                  <td className="text-right text-gray-500">net {money(o.total * (1 - (o.commission_pct || 0) / 100))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
}
