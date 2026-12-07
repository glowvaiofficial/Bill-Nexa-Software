"use client";

import React, { useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, doc, writeBatch, increment } from '@/lib/firebase';
import type { Batch } from '@/types';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Toast } from '@/components/ui/Toast';

const todayIso = () => new Date().toLocaleDateString('en-CA');
const daysBetween = (fromIso: string, toIso: string) =>
  Math.round((new Date(toIso + 'T00:00:00').getTime() - new Date(fromIso + 'T00:00:00').getTime()) / 86400000);

type Band = 'expired' | 'week' | 'month' | 'later' | 'none';

const BANDS: { key: Band; title: string; tone: string }[] = [
  { key: 'expired', title: 'Expired', tone: 'border-red-300 bg-red-50' },
  { key: 'week', title: 'Expiring within 7 days', tone: 'border-amber-300 bg-amber-50' },
  { key: 'month', title: 'Expiring within 30 days', tone: 'border-yellow-300 bg-yellow-50' },
  { key: 'later', title: 'Good for now', tone: 'border-emerald-200 bg-emerald-50' },
  { key: 'none', title: 'No expiry recorded', tone: 'border-gray-200 bg-gray-50' },
];

export default function ExpiryPage() {
  const { batches, products, activeStaff } = useAppState();
  const today = todayIso();
  const canWriteOff = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';

  const live = useMemo(() => batches.filter((b) => b.qty_remaining > 0), [batches]);

  const bandOf = (b: Batch): Band => {
    if (!b.expiry_date) return 'none';
    const d = daysBetween(today, b.expiry_date);
    if (d < 0) return 'expired';
    if (d <= 7) return 'week';
    if (d <= 30) return 'month';
    return 'later';
  };

  const grouped = useMemo(() => {
    const g: Record<Band, Batch[]> = { expired: [], week: [], month: [], later: [], none: [] };
    live.forEach((b) => g[bandOf(b)].push(b));
    (Object.keys(g) as Band[]).forEach((k) => g[k].sort((a, b) => (a.expiry_date || '9999').localeCompare(b.expiry_date || '9999')));
    return g;
  }, [live, today]);

  const stockValue = (list: Batch[]) => list.reduce((s, b) => s + b.qty_remaining * (b.unit_cost || 0), 0);

  const [toastMessage, setToastMessage] = useState('');

  // These two writes used to be separate, unguarded updateDoc calls — the batch zeroing had no
  // try/catch at all, and the product stock decrement swallowed its own failure with .catch(() =>
  // {}). If the second write failed for any reason (the product doc missing, a permission hiccup,
  // a dropped connection) the batch was already gone but the product's on-hand stock was never
  // reduced to match — silently overstating real inventory with nothing shown to the user. A
  // single atomic batch write means either both happen or neither does.
  const writeOff = async (b: Batch) => {
    if (!confirm(`Write off ${b.qty_remaining} × ${b.product_name}? This removes it from stock.`)) return;
    const qty = b.qty_remaining;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'batches', b.id), { qty_remaining: 0 });
      batch.update(doc(db, 'products', b.product_id), { stock: increment(-qty) });
      await batch.commit();
    } catch (err) {
      console.warn('Write-off notice:', err);
      setToastMessage('Could not write off this batch. Check your connection and try again.');
    }
  };

  const exp = grouped.expired.length;
  const soon = grouped.week.length;

  return (
    <div className="space-y-6 font-sans text-[#111827]">
      <div className="flex flex-col gap-3 border-b border-gray-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-xl font-bold">Expiry Tracking</h1>
          <p className="text-xs text-gray-500">Stock is sold in order of expiry, so the soonest-expiring batch goes first. Write off anything that can no longer be sold.</p>
        </div>
        <div className="flex gap-2 text-xs font-semibold">
          {exp > 0 && <span className="rounded-full bg-red-100 px-3 py-1 text-red-800">{exp} expired</span>}
          {soon > 0 && <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800">{soon} expiring this week</span>}
        </div>
      </div>

      {live.length === 0 && (
        <p className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500">No stock batches yet. Receive a purchase with an expiry date on the Purchases page.</p>
      )}

      {BANDS.map((band) => grouped[band.key].length > 0 && (
        <section key={band.key} className={`rounded-2xl border p-5 ${band.tone}`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold">
              {(band.key === 'expired' || band.key === 'week') && <AlertTriangle className="h-4 w-4" />}
              {band.title} · {grouped[band.key].length}
            </h2>
            <span className="text-xs text-gray-600">Value at cost {`₹${stockValue(grouped[band.key]).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}</span>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] uppercase text-gray-500">
              <tr><th className="py-1">Product</th><th>Lot</th><th>Expires</th><th className="text-right">Left</th><th /></tr>
            </thead>
            <tbody>
              {grouped[band.key].map((b) => {
                const d = b.expiry_date ? daysBetween(today, b.expiry_date) : null;
                return (
                  <tr key={b.id} className="border-t border-black/5">
                    <td className="py-2 font-semibold">{b.product_name}</td>
                    <td className="font-mono text-xs text-gray-600">{b.lot_no}</td>
                    <td>{b.expiry_date ? `${b.expiry_date}${d !== null && d >= 0 ? ` (${d}d)` : ` (${Math.abs(d || 0)}d ago)`}` : '—'}</td>
                    <td className="text-right font-mono">{b.qty_remaining}</td>
                    <td className="text-right">
                      {canWriteOff && band.key === 'expired' && (
                        <button type="button" onClick={() => writeOff(b)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-red-700 hover:bg-red-100">
                          <Trash2 className="h-3.5 w-3.5" /> Write off
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}

      {products.length > 0 && live.length > 0 && (
        <p className="text-xs text-gray-400">Products tracked: {new Set(live.map((b) => b.product_id)).size} of {products.length}.</p>
      )}

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </div>
  );
}
