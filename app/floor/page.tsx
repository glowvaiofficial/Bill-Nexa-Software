"use client";

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppState } from '@/lib/store';
import { db, doc, setDoc, deleteDoc } from '@/lib/firebase';
import { Floor3D } from '@/components/table/Floor3D';
import { useTableStatus, TABLE_STATUS_LABEL as STATUS_LABEL, type TableStatus as Status } from '@/components/table/useTableStatus';
import { Plus, Trash2, Users } from 'lucide-react';

const STATUS_STYLE: Record<Status, string> = {
  free: 'bg-white text-nx-ink shadow-[0_5px_0_#C6CDE6]',
  ordering: 'bg-nx-blue text-white shadow-[0_9px_0_#1B27AD] -translate-y-1',
  bill: 'bg-nx-gold text-nx-ink shadow-[0_9px_0_#B77F00] -translate-y-1',
};

export default function FloorPage() {
  const router = useRouter();
  const { tables, dataOwnerId, setCartTableId, setCartOrderType, activeStaff } = useAppState();
  const { statusOf, totalOf } = useTableStatus(dataOwnerId);
  const [section, setSection] = useState('All');
  const [newNumber, setNewNumber] = useState('');
  const [newSection, setNewSection] = useState('Main Hall');
  const [newSeats, setNewSeats] = useState('4');
  const [error, setError] = useState('');

  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';

  const sections = useMemo(() => {
    const names = Array.from(new Set(tables.map((t: any) => t.section || 'Main Hall')));
    return ['All', ...names];
  }, [tables]);

  const shown = tables.filter((t: any) => section === 'All' || (t.section || 'Main Hall') === section);
  const counts: Record<Status, number> = { free: 0, ordering: 0, bill: 0 };
  tables.forEach((t: any) => { counts[statusOf(t)]++; });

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

  const field = 'rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-nx-blue focus:outline-none';

  return (
    <div className="space-y-6 font-sans text-nx-ink">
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
          <button key={s} type="button" onClick={() => setSection(s)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${section === s ? 'bg-nx-blue text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>{s}</button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500">No tables here yet.</p>
      ) : (
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="hidden overflow-hidden rounded-2xl bg-white p-6 md:block xl:sticky xl:top-20">
          <Floor3D tables={shown.slice(0, 36)} statusOf={statusOf} totalOf={totalOf} onOpen={openTable} size={400} />
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-4">
          {shown.map((t: any) => {
            const st = statusOf(t);
            const total = totalOf(t);
            return (
              <div key={t.id} className="flex flex-col gap-2">
                <button type="button" data-tilt onClick={() => openTable(t)} className={`flex min-h-[132px] flex-1 flex-col justify-between rounded-2xl p-4 text-left cursor-pointer ${STATUS_STYLE[st]}`}>
                  <div className="flex items-start justify-between">
                    <span className="font-head text-3xl">{t.table_number}</span>
                    <span className="flex items-center gap-1 text-xs"><Users className="h-3.5 w-3.5" />{t.seats || 4}</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold">{STATUS_LABEL[st]}</p>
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
        </div>
      )}

      {canManage && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <form onSubmit={addTable} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Add a table</p>
            <div className="grid grid-cols-3 gap-3">
              <input value={newNumber} onChange={(e) => setNewNumber(e.target.value.replace(/\D/g, ''))} placeholder="No." className={field} inputMode="numeric" />
              <input value={newSection} onChange={(e) => setNewSection(e.target.value)} placeholder="Section" className={field} />
              <input value={newSeats} onChange={(e) => setNewSeats(e.target.value.replace(/\D/g, ''))} placeholder="Seats" className={field} inputMode="numeric" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Add table</button>
          </form>
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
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
