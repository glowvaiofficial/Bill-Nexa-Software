"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { fetchPublicMenu } from '@/lib/publicMenu';
import type { MenuItem, MenuCategory } from '@/types';
import { Minus, Plus, ShoppingBag, CheckCircle2 } from 'lucide-react';

type CartLine = { item: MenuItem; qty: number };
const money = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function OnlineOrderPage() {
  const params = useParams();
  const outletId = String(params.outletId || '');

  const [outlet, setOutlet] = useState<{ name?: string; phone?: string; address?: string; delivery_enabled?: boolean; accepting_online?: boolean; min_order?: number } | null>(null);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [type, setType] = useState<'takeaway' | 'delivery'>('takeaway');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(true);
  const [placed, setPlaced] = useState<string | null>(null);

  useEffect(() => {
    if (!outletId) return;
    (async () => {
      try {
        const menu = await fetchPublicMenu(outletId);
        setOrdersOpen(menu.ordersOpen);
        setOutlet(menu.outlet as any);
        const cl = menu.categories as unknown as MenuCategory[];
        setCategories(cl.sort((a, b) => a.sort_order - b.sort_order));
        const il = menu.items as unknown as MenuItem[];
        setItems(il.filter((i) => i.is_available !== false));
      } catch (e) {
        console.warn('Storefront load notice:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [outletId]);

  const addQty = (item: MenuItem, delta: number) => {
    setCart((prev) => {
      const found = prev.find((c) => c.item.id === item.id);
      const next = found ? prev.map((c) => (c.item.id === item.id ? { ...c, qty: c.qty + delta } : c)) : [...prev, { item, qty: delta }];
      return next.filter((c) => c.qty > 0);
    });
  };

  const subtotal = cart.reduce((s, c) => s + c.item.price * c.qty, 0);
  const count = cart.reduce((s, c) => s + c.qty, 0);
  const minOrder = Number(outlet?.min_order) || 0;

  const place = async () => {
    setError('');
    if (cart.length === 0) return setError('Add something to your order first.');
    if (!name.trim()) return setError('Enter your name.');
    if (!/^[6-9]\d{9}$/.test(phone.trim())) return setError('Enter a valid 10-digit mobile number.');
    if (type === 'delivery' && !address.trim()) return setError('Enter the delivery address.');
    if (minOrder > 0 && subtotal < minOrder) return setError(`The minimum online order is ${money(minOrder)}.`);
    setPlacing(true);
    try {
      const res = await fetch('/api/online-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outletId,
          type,
          name: name.trim(),
          phone: phone.trim(),
          address: type === 'delivery' ? address.trim() : '',
          items: cart.map((c) => ({ menu_item_id: c.item.id, qty: c.qty })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'We could not place your order. Please try again or call the restaurant.');
        return;
      }
      setPlaced(data.orderNumber);
      setCart([]);
    } catch (e) {
      console.error(e);
      setError('We could not place your order. Please try again or call the restaurant.');
    } finally {
      setPlacing(false);
    }
  };

  const shownItems = useMemo(() => items, [items]);
  const title = outlet?.name || 'Order online';

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-nx-canvas nx-site text-nx-ink"><p className="text-sm">Loading menu…</p></main>;
  }

  // Checked upfront, before the customer can browse the menu or add anything — not after they've
  // filled in their name and phone and pressed Place order. The menu items and prices they'd see
  // below are read straight from this outlet's live menu, so there's nothing stale to show here.
  if (outlet?.accepting_online === false) {
    return (
      <main className="grid min-h-screen place-items-center bg-nx-canvas p-6 nx-site text-nx-ink">
        <div className="max-w-sm space-y-3 nx-card p-8 text-center">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-sm text-nx-ink/70">This restaurant isn&apos;t taking online orders right now. Please check back later{outlet?.phone ? ', or call to order directly.' : '.'}</p>
          {outlet?.phone && <p className="text-sm">Call <a className="font-bold text-nx-blue" href={`tel:+91${outlet.phone.replace(/\D/g, '').slice(-10)}`}>{outlet.phone}</a></p>}
        </div>
      </main>
    );
  }

  if (placed) {
    return (
      <main className="grid min-h-screen place-items-center bg-nx-canvas p-6 nx-site text-nx-ink">
        <div className="max-w-sm space-y-4 nx-card p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="text-3xl font-extrabold">Order received</h1>
          <p className="text-sm text-nx-ink/70">Your order number is <strong>{placed}</strong>. The kitchen has it now.</p>
          {outlet?.phone && <p className="text-sm">Questions? Call <a className="font-bold text-nx-blue" href={`tel:+91${outlet.phone.replace(/\D/g, '').slice(-10)}`}>{outlet.phone}</a></p>}
          <button type="button" onClick={() => setPlaced(null)} className="text-sm font-bold text-nx-blue">Order something else</button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-nx-canvas nx-site text-nx-ink pb-40">
      <header className="sticky top-0 z-10 border-b-[1.5px] border-nx-ink bg-nx-canvas/95 px-5 py-4 backdrop-blur">
        <p className="nx-kicker text-[11px] text-nx-ink/70">Online ordering</p>
        <h1 className="text-3xl font-extrabold leading-tight">{title}</h1>
        {outlet?.address && <p className="text-xs text-nx-ink/65">{outlet.address}</p>}
      </header>

      <div className="mx-auto max-w-2xl space-y-8 px-5 py-6">
        {shownItems.length === 0 && <p className="text-sm text-nx-ink/65">This restaurant has not published its menu yet.</p>}

        {(categories.length
          ? [...categories, { id: '__uncategorized', name: 'Other', sort_order: 999, menu_card: '' } as MenuCategory]
          : [{ id: 'all', name: 'Menu', sort_order: 0, menu_card: '' } as MenuCategory]
        ).map((cat) => {
          // An item whose category_id no longer matches any real category (the category was
          // renamed/deleted elsewhere, but the item still points at the old id) used to simply
          // never render in any section — invisible on the storefront with no error anywhere,
          // for the customer or the restaurant. The catch-all "Other" section above means an item
          // like that still shows up and stays orderable instead of silently disappearing.
          const list = shownItems.filter((i) =>
            categories.length
              ? cat.id === '__uncategorized'
                ? !categories.some((c) => c.id === i.category_id)
                : i.category_id === cat.id
              : true
          );
          if (list.length === 0) return null;
          return (
            <section key={cat.id} className="space-y-3">
              <h2 className="nx-kicker text-nx-ink">{cat.name}</h2>
              <ul className="divide-y divide-nx-line overflow-hidden nx-card !shadow-[4px_4px_0_#0B1026]">
                {list.map((item) => {
                  const inCart = cart.find((c) => c.item.id === item.id)?.qty || 0;
                  return (
                    <li key={item.id} className="flex items-center justify-between gap-4 p-4">
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-sm text-nx-ink/70">{money(item.price)}</p>
                      </div>
                      {inCart === 0 ? (
                        <button type="button" onClick={() => addQty(item, 1)} className="rounded-lg border-[1.5px] border-nx-ink bg-white px-4 py-1.5 text-sm font-bold text-nx-ink shadow-[2px_2px_0_#0B1026] hover:bg-nx-blue hover:text-white">Add</button>
                      ) : (
                        <div className="flex items-center gap-3">
                          <button type="button" onClick={() => addQty(item, -1)} className="grid h-8 w-8 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-white"><Minus className="h-4 w-4" /></button>
                          <span className="w-5 text-center font-bold">{inCart}</span>
                          <button type="button" onClick={() => addQty(item, 1)} className="grid h-8 w-8 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-nx-blue text-white"><Plus className="h-4 w-4" /></button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {cart.length > 0 && (
          <section className="nx-card space-y-4 p-5">
            <p className="font-bold">Your details</p>
            <div className="grid grid-cols-2 gap-2 rounded-xl border-[1.5px] border-nx-ink bg-nx-blue-tint p-1">
              <button type="button" onClick={() => setType('takeaway')} className={`rounded-lg py-2 text-sm font-bold ${type === 'takeaway' ? 'bg-nx-ink text-white' : 'text-nx-ink'}`}>Pick up</button>
              {outlet?.delivery_enabled !== false && <button type="button" onClick={() => setType('delivery')} className={`rounded-lg py-2 text-sm font-bold ${type === 'delivery' ? 'bg-nx-ink text-white' : 'text-nx-ink'}`}>Delivery</button>}
            </div>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full rounded-xl border-[1.5px] border-nx-ink bg-white px-4 py-3 text-sm focus:border-nx-blue focus:outline-none focus:ring-2 focus:ring-nx-blue/30" />
            <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} inputMode="numeric" placeholder="Mobile number" className="w-full rounded-xl border-[1.5px] border-nx-ink bg-white px-4 py-3 text-sm focus:border-nx-blue focus:outline-none focus:ring-2 focus:ring-nx-blue/30" />
            {type === 'delivery' && (
              <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} placeholder="Delivery address" className="w-full rounded-xl border-[1.5px] border-nx-ink bg-white px-4 py-3 text-sm focus:border-nx-blue focus:outline-none focus:ring-2 focus:ring-nx-blue/30" />
            )}
            <p className="text-xs text-nx-ink/65">You pay when you collect or receive the order.</p>
            {minOrder > 0 && subtotal < minOrder && (
              <p className="text-xs font-semibold text-amber-700">Minimum online order is {money(minOrder)} — add {money(minOrder - subtotal)} more.</p>
            )}
            {error && <p className="text-sm text-red-700">{error}</p>}
          </section>
        )}
      </div>

      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 border-t-[1.5px] border-nx-ink bg-white p-4">
          <button type="button" onClick={place} disabled={placing || !ordersOpen || (minOrder > 0 && subtotal < minOrder)} className="mx-auto max-w-2xl nx-btn nx-btn-primary !flex !w-full !justify-between !px-6 !py-4 disabled:opacity-60">
            <span className="flex items-center gap-2 font-bold"><ShoppingBag className="h-5 w-5" />{!ordersOpen ? 'Not taking orders right now' : placing ? 'Placing order…' : `Place order · ${count} item${count > 1 ? 's' : ''}`}</span>
            <span className="font-bold">{money(subtotal)}</span>
          </button>
        </div>
      )}
    </main>
  );
}
