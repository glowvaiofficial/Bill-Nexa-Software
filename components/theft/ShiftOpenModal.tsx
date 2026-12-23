'use client';

import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { auth } from '@/lib/firebase';
import { StaffPINModal } from '@/components/theft/StaffPINModal';

// Start of the day: the person on duty counts the cash in the drawer, then confirms with their PIN.
// The server writes the shift with the time, so it cannot be backdated.

const NOTES = [
  { key: 'd500', label: '₹500', value: 500 },
  { key: 'd200', label: '₹200', value: 200 },
  { key: 'd100', label: '₹100', value: 100 },
  { key: 'd50', label: '₹50', value: 50 },
  { key: 'd20', label: '₹20', value: 20 },
  { key: 'd10', label: '₹10', value: 10 },
] as const;

export function ShiftOpenModal({ date, onClose, onOpened }: { date: string; onClose: () => void; onOpened: () => void }) {
  const { staffList, activeStaff } = useAppState();
  const onDuty = useMemo(() => staffList.filter((s) => s.active), [staffList]);
  const [staffId, setStaffId] = useState(activeStaff?.id || '');
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [coins, setCoins] = useState('');
  const [manual, setManual] = useState('');
  const [useDenominations, setUseDenominations] = useState(true);
  const [error, setError] = useState('');
  const [pinStep, setPinStep] = useState(false);

  const denominationTotal = NOTES.reduce((s, n) => s + n.value * (Number(counts[n.key]) || 0), 0) + (Number(coins) || 0);
  const opening = useDenominations ? denominationTotal : Number(manual) || 0;

  const proceed = () => {
    setError('');
    if (!staffId) return setError('Choose who is on duty.');
    if (!Number.isFinite(opening) || opening < 0) return setError('Count the cash in the drawer.');
    setPinStep(true);
  };

  const field = 'w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-right text-sm font-semibold text-gray-900';

  if (pinStep) {
    const chosen = onDuty.find((s) => s.id === staffId);
    return (
      <StaffPINModal
        title="Open today's shift"
        subtitle={`${chosen?.name || 'Staff'}, enter your PIN to open the shift with ₹${opening} in the drawer.`}
        staff={onDuty.map((s) => ({ id: s.id, name: s.name }))}
        fixedStaffId={staffId}
        onCancel={() => setPinStep(false)}
        onSubmit={async (sid, pin) => {
          const token = await auth.currentUser?.getIdToken();
          const denominations = useDenominations
            ? Object.fromEntries([...NOTES.map((n) => [n.label.replace('₹', ''), Number(counts[n.key]) || 0]), ['coins', Number(coins) || 0]])
            : null;
          const res = await fetch('/api/theft/shift-open', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
            body: JSON.stringify({ staff_id: sid, pin, opening_cash: opening, denominations }),
          });
          if (res.ok) return { ok: true as const };
          const data = await res.json().catch(() => ({}));
          return { ok: false as const, error: data.error || 'The shift could not be opened. Try again.' };
        }}
        onDone={onOpened}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="shift-open-title" className="relative max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-600 hover:bg-gray-100 cursor-pointer"><X className="h-5 w-5" /></button>
        <div>
          <h2 id="shift-open-title" className="text-base font-black text-nx-ink">Open today&apos;s shift</h2>
          <p className="text-xs font-semibold text-gray-700">Date: {date}</p>
        </div>

        {error && <div role="alert" className="rounded-xl border-2 border-red-400 bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{error}</div>}

        <div>
          <label htmlFor="shift-staff" className="mb-1 block text-xs font-bold text-gray-800">Staff on duty</label>
          <select id="shift-staff" value={staffId} onChange={(e) => setStaffId(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900">
            <option value="">Choose…</option>
            {onDuty.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
          </select>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <input type="checkbox" checked={useDenominations} onChange={(e) => setUseDenominations(e.target.checked)} /> Count by notes and coins
          </label>
          {useDenominations ? (
            <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-3">
              {NOTES.map((n) => (
                <div key={n.key} className="flex items-center justify-between gap-2 text-sm font-semibold text-gray-900">
                  <span>{n.label} × </span>
                  <input aria-label={`${n.label} notes`} inputMode="numeric" value={counts[n.key] || ''} onChange={(e) => setCounts({ ...counts, [n.key]: e.target.value.replace(/\D/g, '').slice(0, 5) })} className={field} />
                  <span className="w-24 text-right text-gray-700">= ₹{n.value * (Number(counts[n.key]) || 0)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-2 text-sm font-semibold text-gray-900">
                <span>Coins ₹</span>
                <input aria-label="Coins total" inputMode="numeric" value={coins} onChange={(e) => setCoins(e.target.value.replace(/\D/g, '').slice(0, 6))} className={field} />
                <span className="w-24" />
              </div>
              <p className="border-t border-gray-200 pt-2 text-right text-sm font-black text-nx-ink">Total: ₹{denominationTotal}</p>
            </div>
          ) : (
            <div>
              <label htmlFor="shift-manual" className="mb-1 block text-xs font-bold text-gray-800">Cash in the drawer (₹)</label>
              <input id="shift-manual" inputMode="decimal" value={manual} onChange={(e) => setManual(e.target.value.replace(/[^\d.]/g, '').slice(0, 9))} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900" />
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">Cancel</button>
          <button type="button" onClick={proceed} className="flex-1 rounded-xl bg-nx-blue py-2.5 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer">Open shift</button>
        </div>
      </div>
    </div>
  );
}
