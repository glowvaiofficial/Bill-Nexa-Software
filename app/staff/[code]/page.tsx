"use client";

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { BrandMark } from '@/components/site/Site';
import { Delete } from 'lucide-react';
import { auth, signInWithCustomToken } from '@/lib/firebase';

export default function StaffLoginPage() {
  const params = useParams();
  const router = useRouter();
  const code = String(params.code || '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (value: string) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/staff-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, pin: value }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setError(data.error || 'Login failed.');
        setPin('');
        return;
      }
      await signInWithCustomToken(auth, data.token);
      router.replace('/place-order');
    } catch {
      setError('Could not reach the server. Check your connection.');
      setPin('');
    } finally {
      setBusy(false);
    }
  };

  const press = (d: string) => {
    if (busy || pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    setError('');
    if (next.length === 4) submit(next);
  };

  return (
    <main className="min-h-screen bg-[#F3EEE4] flex items-center justify-center p-6 font-sans text-[#17130F]">
      <div className="w-full max-w-sm rounded-3xl border border-black/10 bg-white p-8 space-y-7">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandMark size={56} />
          <p className="font-display text-2xl">Staff sign-in</p>
          <p className="text-sm text-gray-500">Enter your 4-digit PIN to start working.</p>
        </div>

        <div className="flex justify-center gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full ${i < pin.length ? 'bg-[#2563EB]' : 'bg-gray-200'}`} />
          ))}
        </div>
        {error && <p className="text-center text-sm text-red-600">{error}</p>}

        <div className="grid grid-cols-3 gap-3">
          {['1','2','3','4','5','6','7','8','9'].map((d) => (
            <button key={d} type="button" onClick={() => press(d)} disabled={busy} className="h-14 rounded-2xl bg-gray-100 text-xl font-bold hover:bg-gray-200 disabled:opacity-50">{d}</button>
          ))}
          <span />
          <button type="button" onClick={() => press('0')} disabled={busy} className="h-14 rounded-2xl bg-gray-100 text-xl font-bold hover:bg-gray-200 disabled:opacity-50">0</button>
          <button type="button" onClick={() => { setPin(pin.slice(0, -1)); setError(''); }} className="h-14 rounded-2xl flex items-center justify-center text-gray-500"><Delete className="h-5 w-5" /></button>
        </div>
      </div>
    </main>
  );
}
