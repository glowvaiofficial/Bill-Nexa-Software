"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppState } from '@/lib/store';
import { db, collection, query, where, onSnapshot, doc, setDoc, deleteDoc } from '@/lib/firebase';
import { Plus, Trash2, Users } from 'lucide-react';

type Status = 'free' | 'ordering' | 'bill';

const STATUS_STYLE: Record<Status, string> = {
  free: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  ordering: 'border-blue-300 bg-blue-50 text-blue-900',
  bill: 'border-amber-400 bg-amber-50 text-amber-900',
};
const STATUS_LABEL: Record<Status, string> = { free: 'Free', ordering: 'Ordering', bill: 'Bill requested' };

export default function FloorPage() {
  const router = useRouter();
  const { tables, dataOwnerId, setCartTableId, setCartOrderType, activeStaff } = useAppState();
  const [sessions, setSessions] = useState<Record<string, any>>({});
  const [section, setSection] = useState('All');
  const [newNumber, setNewNumber] = useState('');
  const [newSection, setNewSection] = useState('Main Hall');
  const [newSeats, setNewSeats] = useState('4');
  const [error, setError] = useState('');

  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, 'table_sessions'), where('restaurant_id', '==', dataOwnerId)),
      (snap) => {
        const map: Record<string, any> = {};
        snap.forEach((d) => { map[d.id] = d.data(); });
        setSessions(map);
      },
      (err) => console.warn('Floor sessions notice:', err)
    );
    return () => unsub();
  }, [dataOwnerId]);

  const sessionOf = (table: any) => sessions[`${dataOwnerId}_${table.table_number}`];

  const statusOf = (table: any): Status => {
    const s = sessionOf(table)?.status;
    if (s === 'payment_pending') return 'bill';
    if (s === 'active') return 'ordering';
    return 'free';
  };

  const sections = useMemo(() => {
    const names = Array.from(new Set(tables.map((t: any) => t.section || 'Main Hall')));
    return ['All', ...names];
  }, [tables]);

  const shown = tables.filter((t: any) => section === 'All' || (t.section || 'Main Hall') === section);
  const counts: Record<Status, number> = { free: 0, ordering: 0, bill: 0 };
  tables.forEach((t: any) => { counts[statusOf(t)]++; });

  // The running total: guests' QR rounds plus the dine-in orders the POS has taken for this table.
  const totalOf = (table: any) => {
    const sess = sessionOf(table);
    return (Number(sess?.grand_total) || 0) + (Number(sess?.pos_total) || 0);
  };

  // Releasing frees the table for the next guests. Orders stay in Order History.
  const releaseTable = async (t: any) => {
    if (!dataOwnerId) return;
    if (!confirm(`Release Table ${t.table_number}? It will show as free for the next guests.`)) return;
    await setDoc(doc(db, 'table_sessions', `${dataOwnerId}_${t.table_number}`), {
      id: `${dataOwnerId}_${t.table_number}`,
      restaurant_id: dataOwnerId,
      table_number: t.table_number,
      status: 'available',
      session_token: '',
      session_token_hash: '',
      orders: [],
      subtotal: 0,
      discount: 0,
      grand_total: 0,
      pos_total: 0,
      pos_order_numbers: [],
      released_at: new Date().toISOString(),
    }, { merge: true });
  };

  const openTable = (t: any) => {
    setCartOrderType('dine-in');
    setCartTableId(t.id);
    router.push('/place-order');
  };

  const addTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!dataOwnerId) return;
    const n = Number(newNumber);
    if (!Number.isInteger(n) || n < 1) return setError('Table number must be a whole number above zero.');
    if (tables.some((t: any) => t.table_number === n)) return setError(`Table ${n} already exists.`);
    await setDoc(doc(db, 'floor_tables', `${dataOwnerId}_t${n}`), {
      owner_id: dataOwnerId,
      table_number: n,
      section: newSection.trim() || 'Main Hall',
      seats: Number(newSeats) || 4,
    });
    setNewNumber('');
  };

  const removeTable = async (t: any) => {
    if (!dataOwnerId) return;
    if (confirm(`Remove Table ${t.table_number} from the floor plan?`)) {
      await deleteDoc(doc(db, 'floor_tables', `${dataOwnerId}_t${t.table_number}`));
    }
  };

  const field = 'rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#C8102E] focus:outline-none';

  return (
    <div className="space-y-6 font-sans text-[#111827]">
      <div className="flex flex-col gap-4 border-b border-gray-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-xl font-bold">Floor Plan</h1>
          <p className="text-xs text-gray-500">Tap a table to take its order. Status updates live from guests&rsquo; QR orders and bill requests.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">{counts.free} free</span>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-800">{counts.ordering} ordering</span>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-800">{counts.bill} bill requested</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {sections.map((s) => (
          <button key={s} type="button" onClick={() => setSection(s)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${section === s ? 'bg-[#2563EB] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{s}</button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500">No tables here yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map((t: any) => {
            const st = statusOf(t);
            const total = totalOf(t);
            return (
              <div key={t.id} className="flex flex-col gap-2">
                <button type="button" onClick={() => openTable(t)} className={`flex min-h-[132px] flex-1 flex-col justify-between rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 ${STATUS_STYLE[st]}`}>
                  <div className="flex items-start justify-between">
                    <span className="font-display text-3xl">{t.table_number}</span>
                    <span className="flex items-center gap-1 text-xs"><Users className="h-3.5 w-3.5" />{t.seats || 4}</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide">{STATUS_LABEL[st]}</p>
                    {st !== 'free' && <p className="text-sm font-semibold">₹{total}</p>}
                  </div>
                </button>
                {st !== 'free' && (
                  <button type="button" onClick={() => releaseTable(t)} className="rounded-xl border border-gray-300 bg-white py-2 text-xs font-bold text-gray-700 hover:bg-gray-100">
                    Release table
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {canManage && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <form onSubmit={addTable} className="space-y-3 rounded-2xl border border-gray-200 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Add a table</p>
            <div className="grid grid-cols-3 gap-3">
              <input value={newNumber} onChange={(e) => setNewNumber(e.target.value.replace(/\D/g, ''))} placeholder="No." className={field} inputMode="numeric" />
              <input value={newSection} onChange={(e) => setNewSection(e.target.value)} placeholder="Section" className={field} />
              <input value={newSeats} onChange={(e) => setNewSeats(e.target.value.replace(/\D/g, ''))} placeholder="Seats" className={field} inputMode="numeric" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Add table</button>
          </form>
          <div className="rounded-2xl border border-gray-200 p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Tables ({tables.length})</p>
            <ul className="mt-3 max-h-64 divide-y divide-gray-100 overflow-y-auto">
              {tables.map((t: any) => (
                <li key={t.id} className="flex items-center justify-between py-2 text-sm">
                  <span>Table {t.table_number} · {t.section || 'Main Hall'} · {t.seats || 4} seats</span>
                  <button type="button" onClick={() => removeTable(t)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50" title="Remove"><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
