"use client";

import React, { useEffect, useRef, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, query, where, onSnapshot, doc, updateDoc } from '@/lib/firebase';
import type { KitchenTicket } from '@/types';
import { Flame, Check, Clock, Volume2, VolumeX, ChefHat } from 'lucide-react';

const minutesSince = (iso: string, now: number) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));

function playChime() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {}
}

type Station = 'all' | 'kitchen' | 'bar';

const STATION_LABEL: Record<Station, string> = { all: 'All stations', kitchen: 'Kitchen', bar: 'Bar' };

export default function KitchenPage() {
  const { dataOwnerId } = useAppState();
  const [tickets, setTickets] = useState<KitchenTicket[]>([]);
  const [now, setNow] = useState(Date.now());
  const [soundOn, setSoundOn] = useState(true);
  const [stationFilter, setStationFilter] = useState<Station>('all');
  const seenRef = useRef<Set<string> | null>(null);
  const soundOnRef = useRef(soundOn);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => { soundOnRef.current = soundOn; }, [soundOn]);

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(
      query(collection(db, 'kitchen_tickets'), where('owner_id', '==', dataOwnerId)),
      (snap) => {
        const open: KitchenTicket[] = [];
        snap.forEach((d) => {
          const t = { id: d.id, ...d.data() } as KitchenTicket;
          if (t.status !== 'ready') open.push(t);
        });
        open.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        if (seenRef.current) {
          const fresh = open.filter((t) => !seenRef.current!.has(t.id));
          if (fresh.length > 0 && soundOnRef.current) playChime();
        }
        seenRef.current = new Set(open.map((t) => t.id));
        setTickets(open);
      },
      (err) => console.warn('Kitchen display notice:', err)
    );
    return () => unsub();
  }, [dataOwnerId]);

  const setStatus = (t: KitchenTicket, status: 'cooking' | 'ready') => {
    const stamp = new Date().toISOString();
    updateDoc(doc(db, 'kitchen_tickets', t.id), status === 'cooking'
      ? { status, started_at: stamp }
      : { status, ready_at: stamp }
    ).catch((err) => console.warn('Ticket update notice:', err));
    // The order follows the kitchen: starting a ticket means the order is being cooked.
    if (status === 'cooking' && t.order_id) {
      updateDoc(doc(db, 'orders', t.order_id), { status: 'cooking' }).catch(() => {});
    }
  };

  const forStation = (t: KitchenTicket) =>
    stationFilter === 'all' || t.items.some((i) => (i.station || 'kitchen') === stationFilter);
  const newOnes = tickets.filter((t) => t.status === 'new' && forStation(t));
  const cooking = tickets.filter((t) => t.status === 'cooking' && forStation(t));

  const column = (title: string, list: KitchenTicket[], tone: { band: string; badge: string }) => (
    <section>
      <div className="flex items-center justify-between px-1 pb-2.5">
        <h2 className="text-xl font-bold">{title}</h2>
        <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${tone.badge}`}>{list.length}</span>
      </div>
      <div className={`relative z-[1] h-3.5 rounded-full ${tone.band}`} aria-hidden="true" />
      <div className="grid items-start gap-x-4 gap-y-6 px-3 sm:grid-cols-2">

      {list.length === 0 && (
        <p className="col-span-full p-10 text-center text-sm text-gray-600">
          No tickets here right now.
        </p>
      )}

      {list.map((t, n) => {
        const mins = minutesSince(t.created_at, now);
        const late = mins >= 15;
        const shownItems = t.items.filter((i) => stationFilter === 'all' || (i.station || 'kitchen') === stationFilter);
        return (
          <article
            key={t.id}
            style={{ animationDelay: `${Math.min(n * 60, 480)}ms` }}
            className={`nx-ticket -mt-1 rounded-xl bg-white p-5 ${late ? 'shadow-[0_5px_0_#D92D2D]' : 'shadow-[0_5px_0_#C6CDE6]'}`}
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <p className="text-2xl font-black text-gray-900">
                  {t.table_number ? `Table ${t.table_number}` : t.order_number}
                </p>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {t.order_type}{t.source === 'qr_order' ? ' · guest app' : ''}{t.source === 'online' ? ' · online' : ''}
                </p>
              </div>
              <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${late ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
                <Clock className="h-3.5 w-3.5" />{mins} min
              </span>
            </header>

            <ul className="mt-4 divide-y divide-gray-100">
              {shownItems.map((i, idx) => (
                <li key={idx} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-base font-semibold text-gray-900">
                    {i.name}{i.variant === 'half' ? ' (half)' : ''}
                  </span>
                  <span className="rounded-md bg-nx-blue px-2.5 py-0.5 text-sm font-bold text-white">×{i.qty}</span>
                </li>
              ))}
            </ul>

            {t.notes && (
              <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
                Note: {t.notes}
              </p>
            )}

            <div className="mt-5">
              {t.status === 'new' ? (
                <button
                  type="button"
                  onClick={() => setStatus(t, 'cooking')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-nx-gold py-3 font-bold text-nx-ink"
                >
                  <Flame className="h-4 w-4" /> Start cooking
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStatus(t, 'ready')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 font-bold text-white"
                >
                  <Check className="h-4 w-4" /> Ready to serve
                </button>
              )}
            </div>
          </article>
        );
      })}
      </div>
    </section>
  );

  return (
    <main className="min-h-screen bg-gray-50 font-sans text-gray-900">
      <div className="px-2 pt-1">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-nx-blue text-white">
              <ChefHat className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-black">Kitchen display</h1>
              <p className="text-xs text-gray-500">Live tickets from the POS, table guests and online orders</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            New-ticket sound {soundOn ? 'on' : 'off'}
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-[1360px] px-2 py-6">
        <div className="mb-6 flex flex-wrap gap-2">
          {(['all', 'kitchen', 'bar'] as Station[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStationFilter(s)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                stationFilter === s
                  ? 'bg-nx-blue text-white shadow-sm'
                  : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {STATION_LABEL[s]}
            </button>
          ))}
        </div>

        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-2">
          {column('New', newOnes, { band: 'bg-nx-ink shadow-[inset_0_3px_0_rgba(255,255,255,.22),0_3px_0_#3A4478]', badge: 'bg-nx-ink text-white' })}
          {column('Cooking', cooking, { band: 'bg-nx-gold shadow-[inset_0_3px_0_rgba(255,255,255,.5),0_3px_0_#B77F00]', badge: 'bg-nx-gold text-nx-ink' })}
        </div>
      </div>
    </main>
  );
}
