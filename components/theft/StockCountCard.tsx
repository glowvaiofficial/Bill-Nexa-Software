'use client';

import React, { useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { auth } from '@/lib/firebase';

// The owner counts the tracked menu items. The server checks the count against the last count minus what was sold,
// and alerts on anything missing. The first count only sets the baseline.

export function StockCountCard() {
  const { menuItems } = useAppState();
  const tracked = useMemo(() => menuItems.filter((m) => m.track_stock), [menuItems]);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<{ baseline: boolean; discrepancies: { name: string; expected: number; counted: number; missing: number }[] } | null>(null);

  const submit = async () => {
    setMessage('');
    const lines = tracked
      .filter((m) => counts[m.id] !== undefined && counts[m.id] !== '')
      .map((m) => ({ menu_item_id: m.id, name: m.name, qty: Number(counts[m.id]) }));
    if (lines.length === 0) return setMessage('Count at least one item.');
    setBusy(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/theft/stock-count', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ counts: lines }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || 'The count could not be saved.');
      } else {
        setResult({ baseline: !!data.baseline, discrepancies: data.discrepancies || [] });
        setCounts({});
        setMessage(data.baseline ? 'Baseline saved. Count again later to compare with sales.' : 'Count saved.');
      }
    } catch {
      setMessage('Could not reach the server. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
      <h2 className="text-base font-black text-[#111827]">Stock count</h2>
      <p className="text-xs font-semibold text-gray-700">
        Count the tracked items on the shelf. The next count is checked against the last count minus what was sold in between.
      </p>
      {tracked.length === 0 ? (
        <p className="text-sm font-semibold text-gray-700">No menu items have stock tracking turned on. Turn it on in the menu to count them here.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {tracked.map((m) => (
            <label key={m.id} className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-900">
              <span className="truncate">{m.name}</span>
              <input
                aria-label={`Counted ${m.name}`}
                inputMode="numeric"
                value={counts[m.id] ?? ''}
                placeholder={String(m.stock ?? 0)}
                onChange={(e) => setCounts({ ...counts, [m.id]: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                className="w-24 rounded-lg border border-gray-300 px-2 py-1 text-right text-sm"
              />
            </label>
          ))}
        </div>
      )}
      {message && <p className="text-sm font-semibold text-gray-800">{message}</p>}
      {result && !result.baseline && result.discrepancies.length === 0 && (
        <p className="text-sm font-bold text-emerald-700">Stock matches sales for the items counted.</p>
      )}
      {result && result.discrepancies.length > 0 && (
        <ul className="space-y-1 rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-900">
          {result.discrepancies.map((d) => (
            <li key={d.name}>{d.name}: {d.missing} unaccounted (expected {d.expected}, counted {d.counted})</li>
          ))}
        </ul>
      )}
      {tracked.length > 0 && (
        <button type="button" onClick={submit} disabled={busy} className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer">
          {busy ? 'Saving…' : 'Save stock count'}
        </button>
      )}
    </section>
  );
}
