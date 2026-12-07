'use client';

import React, { useState } from 'react';
import { Lock, Check } from 'lucide-react';

// The staff PIN screen used to unlock the POS and to confirm sensitive actions. It only collects the staff member and
// the PIN. The check itself happens on the server (with the three-strike lockout), through onSubmit.

export interface StaffOption {
  id: string;
  name: string;
}

const shakeStyle = `
@keyframes hfc-pin-shake { 0%,100% { transform: translateX(0); } 20%,60% { transform: translateX(-6px); } 40%,80% { transform: translateX(6px); } }
@keyframes hfc-pin-check { from { transform: scale(0.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
`;

export function StaffPINModal({
  title,
  subtitle,
  staff,
  fixedStaffId,
  onSubmit,
  onCancel,
  onDone,
}: {
  title: string;
  subtitle: string;
  staff: StaffOption[];
  fixedStaffId?: string;
  onSubmit: (staffId: string, pin: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  onCancel?: () => void;
  onDone: () => void;
}) {
  const [staffId, setStaffId] = useState(fixedStaffId || '');
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  const press = (d: string) => {
    if (busy || success) return;
    if (digits.length < 4) setDigits(digits + d);
    try { navigator.vibrate?.(10); } catch { /* not supported */ }
  };

  const submit = async () => {
    if (!staffId) return setError('Who are you? Choose your name first.');
    if (digits.length !== 4) return;
    setBusy(true);
    setError('');
    const result = await onSubmit(staffId, digits);
    setBusy(false);
    if (result.ok) {
      setSuccess(true);
      setTimeout(onDone, 500);
      return;
    }
    setError(result.error);
    setDigits('');
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const key = 'flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-xl font-bold text-gray-900 active:scale-95 active:bg-gray-200 disabled:opacity-40 cursor-pointer';

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }}>
      <style>{shakeStyle}</style>
      <div role="dialog" aria-modal="true" aria-labelledby="staff-pin-title" className="relative w-full max-w-[340px] rounded-2xl bg-white p-8 text-center shadow-2xl">
        {onCancel && (
          <button type="button" onClick={onCancel} className="absolute right-3 top-3 rounded-lg px-2 py-1 text-sm font-bold text-gray-600 hover:bg-gray-100 cursor-pointer">Close</button>
        )}
        {success ? (
          <div className="flex flex-col items-center py-6" style={{ animation: 'hfc-pin-check 0.5s ease-out' }}>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Check className="h-9 w-9" /></div>
            <p className="mt-3 font-bold text-emerald-700">Verified</p>
          </div>
        ) : (
          <>
            <Lock className="mx-auto h-7 w-7 text-[#2563EB]" />
            <h2 id="staff-pin-title" className="mt-2 text-base font-black text-[#111827]">{title}</h2>
            <p className="mt-1 text-sm font-semibold text-gray-700">{subtitle}</p>

            {!fixedStaffId && (
              <div className="mt-4 text-left">
                <label htmlFor="staff-pin-who" className="mb-1 block text-xs font-bold text-gray-700">Who are you?</label>
                <select id="staff-pin-who" value={staffId} onChange={(e) => { setStaffId(e.target.value); setError(''); }} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900">
                  <option value="">Choose your name…</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            )}

            <div className="mt-5 flex justify-center gap-3" style={shake ? { animation: 'hfc-pin-shake 0.45s' } : undefined} aria-label={`${digits.length} of 4 digits entered`}>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`h-12 w-12 rounded-full border-2 ${i < digits.length ? 'border-[#2563EB] bg-[#2563EB]' : 'border-gray-300 bg-white'}`}
                  style={{ width: 48, height: 48 }}
                />
              ))}
            </div>

            {error && <p role="alert" className="mt-3 text-sm font-bold text-red-600">{error}</p>}

            <div className="mt-5 grid grid-cols-3 justify-items-center gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button key={d} type="button" onClick={() => press(d)} disabled={busy} className={key} style={{ width: 64, height: 64 }}>{d}</button>
              ))}
              <button type="button" onClick={() => setDigits(digits.slice(0, -1))} aria-label="Delete last digit" className={key} style={{ width: 64, height: 64 }}>←</button>
              <button type="button" onClick={() => press('0')} disabled={busy} className={key} style={{ width: 64, height: 64 }}>0</button>
              <button
                type="button"
                onClick={submit}
                disabled={busy || digits.length !== 4}
                aria-label="Submit PIN"
                className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2563EB] text-xl font-bold text-white disabled:opacity-40 cursor-pointer"
                style={{ width: 64, height: 64 }}
              >
                ✓
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
