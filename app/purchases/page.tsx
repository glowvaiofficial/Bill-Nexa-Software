"use client";

import React, { useEffect, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, query, where, onSnapshot, doc, setDoc, deleteDoc, increment, writeBatch } from '@/lib/firebase';
import type { Supplier, Purchase, PurchaseLine } from '@/types';
import { Plus, Trash2 } from 'lucide-react';

const money = (n: number) => `₹${(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function PurchasesPage() {
  const { products, dataOwnerId, activeStaff } = useAppState();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';

  // supplier form
  const [sName, setSName] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sGstin, setSGstin] = useState('');

  // purchase form
  const [supplierId, setSupplierId] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [pDate, setPDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const [pick, setPick] = useState('');
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');
  const [expiry, setExpiry] = useState('');
  const [paid, setPaid] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!dataOwnerId) return;
    const u1 = onSnapshot(
      query(collection(db, 'suppliers'), where('owner_id', '==', dataOwnerId)),
      (s) => {
        const list: Supplier[] = []; s.forEach((d) => list.push({ id: d.id, ...d.data() } as Supplier));
        setSuppliers(list.sort((a, b) => a.name.localeCompare(b.name)));
      },
      (err) => console.warn('Suppliers sync notice:', err),
    );
    const u2 = onSnapshot(
      query(collection(db, 'purchases'), where('owner_id', '==', dataOwnerId)),
      (s) => {
        const list: Purchase[] = []; s.forEach((d) => list.push({ id: d.id, ...d.data() } as Purchase));
        setPurchases(list.sort((a, b) => b.created_at.localeCompare(a.created_at)));
      },
      (err) => console.warn('Purchases sync notice:', err),
    );
    return () => { u1(); u2(); };
  }, [dataOwnerId]);

  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 3000); };

  const addSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dataOwnerId || !sName.trim()) return flash(false, 'Enter the supplier name.');
    try {
      await setDoc(doc(db, 'suppliers', `sup-${Date.now()}`), {
        owner_id: dataOwnerId, name: sName.trim(), phone: sPhone.trim(), gstin: sGstin.trim().toUpperCase(), created_at: new Date().toISOString(),
      });
      setSName(''); setSPhone(''); setSGstin('');
      flash(true, 'Supplier saved.');
    } catch {
      flash(false, 'Could not save supplier. Check permissions or connection.');
    }
  };

  const addLine = () => {
    const p = products.find((x) => x.id === pick);
    const q = Number(qty), c = Number(cost);
    if (!p) return flash(false, 'Choose a product.');
    if (!qty.trim() || !Number.isFinite(q) || q <= 0) return flash(false, 'Quantity must be above zero.');
    if (!cost.trim() || !Number.isFinite(c) || c < 0) return flash(false, 'Enter the unit cost.');
    setLines([...lines, { product_id: p.id, name: p.name, qty: q, unit_cost: c, expiry_date: expiry }]);
    setPick(''); setQty(''); setCost(''); setExpiry('');
  };

  const total = lines.reduce((s, l) => s + l.qty * l.unit_cost, 0);

  const savePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dataOwnerId || busy) return;
    const sup = suppliers.find((s) => s.id === supplierId);
    if (!sup) return flash(false, 'Choose a supplier.');
    if (!pDate) return flash(false, 'Choose the purchase date.');
    if (lines.length === 0) return flash(false, 'Add at least one product.');
    setBusy(true);
    const id = `pur-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const paidAmt = Math.max(0, Math.min(Number(paid) || 0, total));
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'purchases', id), {
        owner_id: dataOwnerId,
        supplier_id: sup.id,
        supplier_name: sup.name,
        invoice_no: invoiceNo.trim(),
        purchase_date: pDate,
        lines,
        total: Math.round(total * 100) / 100,
        paid: paidAmt,
        created_at: nowIso,
      });
      // Aggregate product stock & latest cost per product so each product is updated once per batch.
      const productUpdates = new Map<string, { qty: number; cost: number }>();
      lines.forEach((l, idx) => {
        batch.set(doc(db, 'batches', `bat-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`), {
          owner_id: dataOwnerId,
          product_id: l.product_id,
          product_name: l.name,
          lot_no: invoiceNo.trim() || id,
          qty_remaining: l.qty,
          expiry_date: l.expiry_date || '',
          unit_cost: l.unit_cost,
          received_at: nowIso,
        });
        const prev = productUpdates.get(l.product_id);
        productUpdates.set(l.product_id, { qty: (prev?.qty || 0) + l.qty, cost: l.unit_cost });
      });
      productUpdates.forEach((u, productId) => {
        batch.update(doc(db, 'products', productId), { stock: increment(u.qty), cost: u.cost });
      });
      await batch.commit();
      setLines([]); setInvoiceNo(''); setPaid(''); setSupplierId('');
      flash(true, `Purchase received. ${lines.length} line${lines.length > 1 ? 's' : ''} restocked.`);
    } catch {
      flash(false, 'Could not save purchase. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const removeSupplier = async (s: Supplier) => {
    if (!confirm(`Delete ${s.name}?`)) return;
    try {
      await deleteDoc(doc(db, 'suppliers', s.id));
    } catch {
      flash(false, 'Could not delete supplier.');
    }
  };

  const field = 'w-full min-w-0 rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';

  if (!canManage) {
    return <p className="p-10 text-center text-sm text-gray-500">Purchases are managed by the owner or a manager.</p>;
  }

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">Purchases &amp; Suppliers</h1>
        <p className="text-xs text-gray-500">Record what you buy. Receiving a purchase adds the quantities to stock and updates each product&rsquo;s cost.</p>
      </div>

      {msg && <p className={`rounded-xl px-4 py-2 text-sm font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={addSupplier} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Add a supplier</p>
          <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Supplier name" className={field} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input value={sPhone} onChange={(e) => setSPhone(e.target.value)} placeholder="Phone" className={field} />
            <input value={sGstin} onChange={(e) => setSGstin(e.target.value)} placeholder="GSTIN (optional)" className={field} />
          </div>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Save supplier</button>
          <ul className="mt-2 divide-y divide-gray-100">
            {suppliers.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                <span>{s.name}{s.phone ? ` · ${s.phone}` : ''}</span>
                <button type="button" onClick={() => removeSupplier(s)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </form>

        <form onSubmit={savePurchase} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Receive a purchase</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={field}>
              <option value="">Choose supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="Supplier invoice no." className={field} />
            <input type="date" value={pDate} onChange={(e) => setPDate(e.target.value)} className={field} />
            <input value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" placeholder="Amount paid now ₹" className={field} />
          </div>

          <div className="rounded-xl bg-gray-50 p-3 space-y-2">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_0.6fr_0.7fr_0.9fr_auto]">
              <select value={pick} onChange={(e) => setPick(e.target.value)} className={field}>
                <option value="">Product</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" placeholder="Qty" className={field} />
              <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="Unit ₹" className={field} />
              <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} title="Expiry date" className={field} />
              <button type="button" onClick={addLine} className="rounded-xl bg-gray-200 px-3 text-sm font-bold">Add</button>
            </div>
            {products.length === 0 && <p className="text-[11px] text-gray-500">Add products on the Retail Products page first.</p>}
          </div>

          {lines.length > 0 && (
            <table className="w-full text-sm">
              <tbody>
                {lines.map((l, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="py-1.5">{l.name}</td>
                    <td className="py-1.5 text-right">{l.qty} × {money(l.unit_cost)}</td>
                    <td className="py-1.5 text-right font-semibold">{money(l.qty * l.unit_cost)}</td>
                    <td><button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="ml-2 text-red-600">×</button></td>
                  </tr>
                ))}
                <tr><td colSpan={2} className="py-2 font-bold">Total</td><td className="py-2 text-right font-bold">{money(total)}</td><td /></tr>
              </tbody>
            </table>
          )}

          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white">Receive into stock</button>
        </form>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Purchase history</p>
        {purchases.length === 0 ? <p className="mt-4 text-sm text-gray-500">No purchases yet.</p> : (
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-[11px] uppercase text-gray-500">
              <tr><th className="py-2">Date</th><th>Supplier</th><th>Invoice</th><th>Items</th><th className="text-right">Total</th><th className="text-right">Due</th></tr>
            </thead>
            <tbody>
              {purchases.map((p) => (
                <tr key={p.id} className="border-t border-gray-100">
                  <td className="py-2">{p.purchase_date}</td>
                  <td>{p.supplier_name}</td>
                  <td>{p.invoice_no || '—'}</td>
                  <td>{p.lines.map((l) => `${l.name} ×${l.qty}`).join(', ')}</td>
                  <td className="text-right">{money(p.total)}</td>
                  <td className="text-right font-semibold">{money(p.total - p.paid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
