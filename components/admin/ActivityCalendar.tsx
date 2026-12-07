'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db, collection, getDocs, query, where } from '@/lib/firebase';

// Admin calendar: pick a date to see how many outlets were active that day, and which ones.
// Counts come from one record per outlet per day, written at each owner sign-in. Days before that
// were not recorded, so they show no data rather than zero.

interface DayRecord {
  owner_id: string;
  date: string;
  last_seen_at: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayKey = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export function ActivityCalendar({ names }: { names: Record<string, string> }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [records, setRecords] = useState<DayRecord[]>([]);
  const [selected, setSelected] = useState<string>(todayKey());
  const [error, setError] = useState('');

  useEffect(() => {
    const first = keyOf(year, month, 1);
    const last = keyOf(year, month, new Date(year, month + 1, 0).getDate());
    let cancelled = false;
    getDocs(query(collection(db, 'activity_days'), where('date', '>=', first), where('date', '<=', last)))
      .then((snap) => { if (!cancelled) setRecords(snap.docs.map((d) => d.data() as DayRecord)); })
      .catch(() => { if (!cancelled) setError('The activity calendar could not be loaded.'); });
    return () => { cancelled = true; };
  }, [year, month]);

  // Distinct active outlets per day.
  const byDay = useMemo(() => {
    const map = new Map<string, DayRecord[]>();
    for (const r of records) map.set(r.date, [...(map.get(r.date) || []), r]);
    return map;
  }, [records]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startWeekday = new Date(year, month, 1).getDay();
  const cells: (number | null)[] = [...Array(startWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const monthLabel = new Date(year, month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const move = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const chosen = byDay.get(selected) || [];
  const chosenIds = Array.from(new Set(chosen.map((r) => r.owner_id)));

  return (
    <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-black text-lg text-[#111827]">Activity calendar</h2>
          <p className="text-xs text-gray-600">Pick a day to see how many outlets were active. Days before this feature started show no data.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="rounded-lg border border-gray-300 p-1.5 hover:bg-gray-50 cursor-pointer"><ChevronLeft className="h-4 w-4" /></button>
          <span className="min-w-[10rem] text-center text-sm font-bold text-gray-900">{monthLabel}</span>
          <button type="button" onClick={() => move(1)} aria-label="Next month" className="rounded-lg border border-gray-300 p-1.5 hover:bg-gray-50 cursor-pointer"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-gray-600">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={`e${i}`} />;
          const key = keyOf(year, month, day);
          const count = new Set((byDay.get(key) || []).map((r) => r.owner_id)).size;
          const isSel = key === selected;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              className={`flex h-16 flex-col items-center justify-center rounded-xl border text-sm cursor-pointer ${isSel ? 'border-[#2563EB] bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}
            >
              <span className="font-bold text-gray-900">{day}</span>
              {count > 0 && <span className="text-[11px] font-extrabold text-emerald-700">{count} active</span>}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-bold text-gray-900">
          {selected}: {chosenIds.length} active outlet{chosenIds.length === 1 ? '' : 's'}
        </p>
        {chosenIds.length === 0 ? (
          <p className="mt-1 text-xs text-gray-600">No outlet signed in on this day.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-xs text-gray-800">
            {chosenIds.map((id) => {
              const seen = chosen.find((r) => r.owner_id === id)?.last_seen_at;
              return (
                <li key={id}>
                  {names[id] || 'Unnamed outlet'}
                  {seen ? ` · last seen ${new Date(seen).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}` : ''}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
