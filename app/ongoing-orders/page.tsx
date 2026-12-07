"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import type { Order, OrderStatus } from '@/types';
import { Clock, Check, Flame, Utensils, CheckCircle2 } from 'lucide-react';

// Orders still open: placed, being cooked, or served but not yet closed.
const OPEN: OrderStatus[] = ['pending', 'cooking', 'served'];
const LATE_MINUTES = 15;

type Filter = 'all' | 'pending' | 'cooking' | 'served';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All open' },
  { key: 'pending', label: 'Waiting' },
  { key: 'cooking', label: 'Cooking' },
  { key: 'served', label: 'Served' },
];

const STATUS_PILL: Record<string, string> = {
  pending: 'bg-red-50 text-red-800 border-red-200',
  cooking: 'bg-amber-50 text-amber-800 border-amber-200',
  served: 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

const SOURCE_LABEL: Record<string, string> = {
  pos: 'POS',
  qr_order: 'Table QR',
  online: 'Online',
  aggregator: 'Platform',
};

const minutesSince = (iso: string, now: number) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));

export default function OngoingOrdersPage() {
  const { orders, updateOrderStatus } = useAppState();
  const [filter, setFilter] = useState<Filter>('all');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // Live from the store: orders from every device for this outlet appear here as they are saved.
  const open = useMemo(
    () => orders
      .filter((o) => !o.is_deleted && OPEN.includes(o.status))
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
    [orders]
  );

  const counts = {
    all: open.length,
    pending: open.filter((o) => o.status === 'pending').length,
    cooking: open.filter((o) => o.status === 'cooking').length,
    served: open.filter((o) => o.status === 'served').length,
  };

  const shown = filter === 'all' ? open : open.filter((o) => o.status === filter);

  const where = (o: Order) => {
    if (o.type === 'dine-in') return o.table_number ? `Table ${o.table_number}` : 'Dine-in';
    if (o.type === 'delivery') return 'Delivery';
    return 'Takeaway';
  };

  const actionsFor = (o: Order) => {
    if (o.status === 'pending') {
      return (
        <>
          <button type="button" onClick={() => updateOrderStatus(o.id, 'cooking')}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-amber-600">
            <Flame className="h-4 w-4" /> Start cooking
          </button>
          <button type="button" onClick={() => updateOrderStatus(o.id, 'served')}
            className="rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-100">
            Mark served
          </button>
        </>
      );
    }
    if (o.status === 'cooking') {
      return (
        <button type="button" onClick={() => updateOrderStatus(o.id, 'served')}
          className="col-span-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700">
          Mark served
        </button>
      );
    }
    return (
      <button type="button" onClick={() => updateOrderStatus(o.id, 'completed')}
        className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700">
        <Check className="h-4 w-4" /> Complete order
      </button>
    );
  };

  return (
    <div className="space-y-6 font-sans text-gray-900">
      <div className="flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-black">Ongoing orders</h1>
          <p className="text-xs text-gray-500">
            Open orders from the POS, table QR and online. They update live on every device. Complete an order once it has been served.
          </p>
        </div>
        <p className="text-sm font-semibold text-gray-700">{open.length} open</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              filter === f.key ? 'bg-[#2563EB] text-white shadow-sm' : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            {f.label} · {counts[f.key]}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="space-y-2 rounded-2xl border border-dashed border-gray-300 bg-white py-16 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="text-base font-bold">Nothing open right now</h3>
          <p className="text-xs text-gray-500">New orders from the POS, table QR and online will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((o) => {
            const mins = minutesSince(o.created_at, now);
            const late = o.status !== 'served' && mins >= LATE_MINUTES;
            return (
              <article key={o.id} className={`flex flex-col rounded-2xl border-2 bg-white p-5 shadow-sm ${late ? 'border-red-400' : 'border-gray-200'}`}>
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-black">{where(o)}</p>
                    <p className="text-xs text-gray-500">
                      {o.order_number} · {SOURCE_LABEL[o.source || 'pos'] || 'POS'}
                      {o.taken_by ? ` · ${o.taken_by}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${STATUS_PILL[o.status] || ''}`}>
                      {o.status === 'pending' ? 'Waiting' : o.status}
                    </span>
                    <span className={`flex items-center gap-1 text-xs font-bold ${late ? 'text-red-700' : 'text-gray-500'}`}>
                      <Clock className="h-3.5 w-3.5" /> {mins} min{late ? ' · late' : ''}
                    </span>
                  </div>
                </header>

                <ul className="mt-4 flex-1 divide-y divide-gray-100">
                  {o.items.map((item, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-3 py-2">
                      <span className="text-sm font-semibold">
                        {item.qty} × {item.item_name}{item.variant === 'half' ? ' (half)' : ''}
                      </span>
                      <span className="text-xs text-gray-500">₹{(item.price * item.qty).toFixed(0)}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-sm">
                  <span className="font-black">Total ₹{Number(o.total).toFixed(2)}</span>
                  <span className="text-xs font-semibold capitalize text-gray-500">{o.payment_method}</span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">{actionsFor(o)}</div>

                {o.type === 'dine-in' && o.status === 'served' && (
                  <p className="mt-3 flex items-center gap-1.5 text-[11px] text-gray-500">
                    <Utensils className="h-3.5 w-3.5" /> Release the table from the Floor Plan when the guests leave.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
