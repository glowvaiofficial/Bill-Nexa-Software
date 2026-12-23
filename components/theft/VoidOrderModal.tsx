'use client';

import React, { useMemo, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { auth } from '@/lib/firebase';
import { voidNeedsApproval } from '@/lib/theftPolicy';

// Voiding a saved bill. The owner's own session needs only a reason. Any staff member must have a manager
// (or the owner) enter their PIN. The server checks the PIN and writes the audit trail.

const REASONS = [
  'Customer cancelled the order',
  'Wrong item added by mistake',
  'Kitchen could not prepare it',
  'Customer changed their mind',
  'Owner approved',
  'Other',
];

const money = (n: number) => `₹${(Number(n) || 0).toLocaleString('en-IN')}`;

export function VoidOrderModal({
  order,
  onClose,
  onDone,
}: {
  order: { id: string; order_number?: string | number; total?: number };
  onClose: () => void;
  onDone: () => void;
}) {
  const { activeStaff, staffList, userProfile } = useAppState();
  const ownerSession = !activeStaff || activeStaff.role === 'owner';
  const needsApproval = !ownerSession && voidNeedsApproval(userProfile);
  const approvers = useMemo(
    () => staffList.filter((s) => s.active && (s.role === 'manager' || s.role === 'owner') && s.id !== activeStaff?.id),
    [staffList, activeStaff?.id],
  );

  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState('');
  const [approverId, setApproverId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const addDigit = (d: string) => {
    if (pin.length < 4) setPin(pin + d);
  };

  const submit = async () => {
    setError('');
    if (reason === 'Other' && !note.trim()) return setError('Write the reason in the note.');
    if (needsApproval) {
      if (!approverId) return setError('Choose the manager who is approving.');
      if (pin.length !== 4) return setError('Enter the 4-digit PIN.');
    }
    setBusy(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/theft/void', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({
          order_id: order.id,
          reason,
          note,
          approver_staff_id: needsApproval ? approverId : undefined,
          approver_pin: needsApproval ? pin : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'The void could not be completed.');
        setPin('');
        setBusy(false);
        return;
      }
      onDone();
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-white/80 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="void-title" className="relative w-full max-w-md space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-600 hover:bg-gray-100 cursor-pointer">
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <Lock className="h-6 w-6 text-nx-blue" />
          <h2 id="void-title" className="text-base font-black text-nx-ink">Void bill {String(order.order_number ?? order.id).replace(/^#?/, '#')}</h2>
        </div>
        <p className="text-sm font-semibold text-gray-800">
          Amount: {money(order.total ?? 0)}. A voided bill is removed from sales and kept in the voids record with who voided it and who approved.
        </p>

        {error && <div role="alert" className="rounded-xl border-2 border-red-400 bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{error}</div>}

        <div>
          <label htmlFor="void-reason" className="mb-1 block text-xs font-bold text-gray-800">Reason *</label>
          <select id="void-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900">
            {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="void-note" className="mb-1 block text-xs font-bold text-gray-800">Note {reason === 'Other' ? '*' : '(optional)'}</label>
          <input id="void-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900" />
        </div>

        {needsApproval && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-bold text-amber-900">A manager or the owner must approve this void.</p>
            <div>
              <label htmlFor="void-approver" className="mb-1 block text-xs font-bold text-gray-800">Approver *</label>
              <select id="void-approver" value={approverId} onChange={(e) => setApproverId(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900">
                <option value="">Choose…</option>
                {approvers.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.role})</option>)}
              </select>
            </div>
            <div>
              <p className="mb-1 text-xs font-bold text-gray-800">Approver PIN</p>
              <div className="mb-3 flex justify-center gap-3" aria-label={`${pin.length} of 4 digits entered`}>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`h-4 w-4 rounded-full border-2 ${i < pin.length ? 'border-nx-blue bg-nx-blue' : 'border-gray-300 bg-white'}`} />
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button key={d} type="button" onClick={() => addDigit(d)} className="h-12 rounded-full bg-white text-lg font-black text-gray-900 shadow-sm hover:bg-gray-100 cursor-pointer">{d}</button>
                ))}
                <button type="button" onClick={() => setPin(pin.slice(0, -1))} className="h-12 rounded-full bg-white text-sm font-bold text-gray-800 hover:bg-gray-100 cursor-pointer">Clear</button>
                <button type="button" onClick={() => addDigit('0')} className="h-12 rounded-full bg-white text-lg font-black text-gray-900 shadow-sm hover:bg-gray-100 cursor-pointer">0</button>
                <button type="button" onClick={() => setPin(pin.slice(0, -1))} aria-label="Delete last digit" className="h-12 rounded-full bg-white text-lg font-black text-gray-900 hover:bg-gray-100 cursor-pointer">←</button>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">Cancel</button>
          <button type="button" disabled={busy} onClick={submit} className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer">
            {busy ? 'Voiding…' : 'Void bill'}
          </button>
        </div>
      </div>
    </div>
  );
}
