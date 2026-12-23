"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { ROLE_LABEL } from '@/lib/staff';
import { Delete, LogOut } from 'lucide-react';

export function StaffLock() {
  const { staffList, signInStaff, logoutUser } = useAppState();
  const [selected, setSelected] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const press = (d: string) => {
    if (pin.length >= 6) return;
    setError('');
    setPin(pin + d);
  };

  const submit = async (value: string) => {
    if (!selected || !value) return;
    setBusy(true);
    const ok = await signInStaff(selected, value);
    setBusy(false);
    if (!ok) {
      setError('Wrong PIN. Try again.');
      setPin('');
    }
  };

  return (
    <div className="nx-app min-h-screen flex items-center justify-center p-6 font-sans text-nx-ink">
      <div className="w-full max-w-sm nx-dockpop-d rounded-3xl bg-white p-7 space-y-6">
        <div className="text-center">
          <h1 className="mt-1 font-head text-3xl">Select your name</h1>
        </div>

        {!selected ? (
          <div className="grid grid-cols-2 gap-3">
            {staffList.map((m) => (
              <button key={m.id} type="button" onClick={() => { setSelected(m.id); setPin(''); setError(''); }} className="rounded-2xl bg-nx-blue-tint p-4 text-left shadow-[0_4px_0_#B9C2F5] transition-transform active:translate-y-1 active:shadow-none">
                <p className="font-bold">{m.name}</p>
                <p className="text-xs text-gray-500">{ROLE_LABEL[m.role]}</p>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            <p className="text-center text-sm">Enter PIN for <strong>{staffList.find((m) => m.id === selected)?.name}</strong></p>
            <div className="flex justify-center gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < pin.length ? 'bg-nx-blue' : 'bg-gray-200'}`} />
              ))}
            </div>
            {error && <p className="text-center text-sm text-red-600">{error}</p>}
            <div className="grid grid-cols-3 gap-x-3 gap-y-4">
              {['1','2','3','4','5','6','7','8','9'].map((d) => (
                <button key={d} type="button" onClick={() => { const next = pin + d; setPin(next); setError(''); if (next.length === 4) submit(next); }} disabled={busy} className="h-14 rounded-2xl bg-nx-blue-tint text-xl font-bold shadow-[0_5px_0_#B9C2F5] transition-[transform,box-shadow] duration-100 active:translate-y-[5px] active:shadow-none disabled:opacity-50">{d}</button>
              ))}
              <button type="button" onClick={() => setSelected(null)} className="h-14 rounded-2xl text-sm text-gray-500">Back</button>
              <button type="button" onClick={() => press('0')} disabled={busy} className="h-14 rounded-2xl bg-nx-blue-tint text-xl font-bold shadow-[0_5px_0_#B9C2F5] transition-[transform,box-shadow] duration-100 active:translate-y-[5px] active:shadow-none disabled:opacity-50">0</button>
              <button type="button" onClick={() => setPin(pin.slice(0, -1))} className="h-14 rounded-2xl flex items-center justify-center text-gray-500"><Delete className="h-5 w-5" /></button>
            </div>
          </div>
        )}

        <button type="button" onClick={() => logoutUser()} className="flex w-full items-center justify-center gap-2 text-xs text-gray-500 hover:text-nx-blue">
          <LogOut className="h-3.5 w-3.5" /> Sign out of this outlet
        </button>
      </div>
    </div>
  );
}
