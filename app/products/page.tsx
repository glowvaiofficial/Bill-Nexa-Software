"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, doc, setDoc, updateDoc, deleteDoc, increment } from '@/lib/firebase';
import { Plus, Trash2, Search, AlertTriangle } from 'lucide-react';

export default function ProductsPage() {
  const { products, dataOwnerId, activeStaff } = useAppState();
  const [q, setQ] = useState('');
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [cost, setCost] = useState('');
  const [stock, setStock] = useState('');
  const [lowAt, setLowAt] = useState('5');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';
  const field = 'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';

  const shown = products.filter((p) => {
    const s = q.trim().toLowerCase();
    return !s || p.name.toLowerCase().includes(s) || p.barcode.includes(s) || (p.category || '').toLowerCase().includes(s);
  });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSaved('');
    if (!dataOwnerId) return;
    const code = barcode.trim();
    if (!code) return setError('Enter a barcode (scan it or type the number).');
    if (products.some((p) => p.barcode === code)) return setError('A product with this barcode already exists.');
    if (!name.trim()) return setError('Enter the product name.');
    const sell = Number(price);
    const costNum = cost.trim() ? Number(cost) : 0;
    const stockNum = stock.trim() ? Number(stock) : 0;
    const lowNum = lowAt.trim() ? Number(lowAt) : 0;
    if (!(sell > 0)) return setError('Enter a selling price above zero.');
    if (!(costNum >= 0) || !(stockNum >= 0) || !(lowNum >= 0)) return setError('Cost, stock, and alert level must be zero or above.');
    const id = `prd-${Date.now()}`;
    try {
      await setDoc(doc(db, 'products', id), {
        owner_id: dataOwnerId,
        barcode: code,
        name: name.trim(),
        category: category.trim(),
        price: sell,
        cost: costNum,
        stock: stockNum,
        low_stock_at: lowNum,
        active: true,
        created_at: new Date().toISOString(),
      });
      setSaved(`${name.trim()} added.`);
      setBarcode(''); setName(''); setCategory(''); setPrice(''); setCost(''); setStock('');
    } catch {
      setError('Could not add product. Check permissions or connection.');
    }
  };

  const adjust = async (id: string, currentStock: number, delta: number) => {
    if (delta < 0 && currentStock <= 0) return;
    setError('');
    try {
      await updateDoc(doc(db, 'products', id), { stock: increment(delta) });
    } catch {
      setError('Could not update stock. Check your connection.');
    }
  };

  const toggle = async (id: string, active: boolean) => {
    setError('');
    try {
      await updateDoc(doc(db, 'products', id), { active: !active });
    } catch {
      setError('Could not update product status.');
    }
  };

  const remove = async (id: string, n: string) => {
    if (!confirm(`Delete ${n}?`)) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'products', id));
    } catch {
      setError('Could not delete product.');
    }
  };

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="flex flex-col gap-3 border-b border-gray-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-xl font-bold">Retail Products</h1>
          <p className="text-xs text-gray-500">Sell packaged goods by barcode. Scan at the POS and stock falls automatically on each sale.</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, barcode, category" className={`${field} pl-9`} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        {canManage && (
          <form onSubmit={add} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">New product</p>
            <input value={barcode} onChange={(e) => setBarcode(e.target.value.replace(/\s/g, ''))} placeholder="Barcode (scan or type)" className={field} />
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Product name" className={field} />
            <div className="grid grid-cols-2 gap-3">
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" className={field} />
              <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Selling price ₹" className={field} />
              <input value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="Cost ₹ (optional)" className={field} />
              <input value={stock} onChange={(e) => setStock(e.target.value)} inputMode="numeric" placeholder="Opening stock" className={field} />
            </div>
            <div>
              <label className="text-[11px] text-gray-500">Warn me when stock falls to</label>
              <input value={lowAt} onChange={(e) => setLowAt(e.target.value)} inputMode="numeric" className={field} />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            {saved && <p className="text-sm text-emerald-700">{saved}</p>}
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Add product</button>
          </form>
        )}

        <div className={`rounded-2xl border border-gray-200 bg-white p-5 ${canManage ? '' : 'lg:col-span-2'}`}>
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Products ({shown.length})</p>
          {shown.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">No products yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-100">
              {shown.map((p) => {
                const low = p.stock <= p.low_stock_at;
                return (
                  <li key={p.id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${p.active ? '' : 'opacity-50'}`}>
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="font-mono text-[11px] text-gray-500">{p.barcode}{p.category ? ` · ${p.category}` : ''} · ₹{p.price}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {low && <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800"><AlertTriangle className="h-3 w-3" />Low</span>}
                      <button type="button" disabled={p.stock <= 0} onClick={() => void adjust(p.id, p.stock, -1)} className="h-7 w-7 rounded-lg bg-gray-100 font-bold disabled:opacity-40">−</button>
                      <span className="w-12 text-center font-mono font-bold">{p.stock}</span>
                      <button type="button" onClick={() => void adjust(p.id, p.stock, 1)} className="h-7 w-7 rounded-lg bg-gray-100 font-bold">+</button>
                      {canManage && (
                        <>
                          <button type="button" onClick={() => void toggle(p.id, p.active)} className="ml-2 text-[11px] font-semibold text-gray-600 hover:underline">{p.active ? 'Pause' : 'Resume'}</button>
                          <button type="button" onClick={() => void remove(p.id, p.name)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
