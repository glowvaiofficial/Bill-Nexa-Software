'use client';

import React, { useMemo, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { auth } from '@/lib/firebase';

// A manager (or the owner) approves something with their PIN. The server checks the PIN, keeps the lockout, and
// writes the audit record. The modal only collects the approver and the PIN, and reports the approval id back.

export function ManagerPinModal({
  title,
  message,
  endpoint,
  payload,
  submitLabel,
  onApproved,
  onCancel,
}: {
  title: string;
  message: string;
  endpoint: string;
  payload: Record<string, unknown>;
  submitLabel: string;
  onApproved: (approvalId: string) => void;
  onCancel: () => void;
}) {
  const { activeStaff, staffList } = useAppState();
  const approvers = useMemo(
    () => staffList.filter((s) => s.active && (s.role === 'manager' || s.role === 'owner') && s.id !== activeStaff?.id),
    [staffList, activeStaff?.id],
  );

  const [approverId, setApproverId] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const addDigit = (d: string) => {
    if (pin.length < 4) setPin(pin + d);
  };

  const submit = async () => {
    setError('');
    if (!approverId) return setError('Choose the manager who is approving.');
    if (pin.length !== 4) return setError('Enter the 4-digit PIN.');
    setBusy(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
        body: JSON.stringify({ ...payload, approver_staff_id: approverId, approver_pin: pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.approval_id) {
        setError(data.error || 'The approval could not be completed.');
        setPin('');
        setBusy(false);
        return;
      }
      onApproved(data.approval_id);
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-white/80 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="manager-pin-title" className="relative w-full max-w-md space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
        <button type="button" onClick={onCancel} aria-label="Close" className="absolute right-3 top-3 rounded-lg p-1.5 text-gray-600 hover:bg-gray-100 cursor-pointer">
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <Lock className="h-6 w-6 text-[#2563EB]" />
          <h2 id="manager-pin-title" className="text-base font-black text-[#111827]">{title}</h2>
        </div>
        <p className="text-sm font-semibold text-gray-800">{message}</p>

        {error && <div role="alert" className="rounded-xl border-2 border-red-400 bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{error}</div>}

        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div>
            <label htmlFor="manager-pin-approver" className="mb-1 block text-xs font-bold text-gray-800">Approver *</label>
            <select id="manager-pin-approver" value={approverId} onChange={(e) => setApproverId(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900">
              <option value="">Choose…</option>
              {approvers.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.role})</option>)}
            </select>
          </div>
          <div>
            <p className="mb-1 text-xs font-bold text-gray-800">Approver PIN</p>
            <div className="mb-3 flex justify-center gap-3" aria-label={`${pin.length} of 4 digits entered`}>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-4 w-4 rounded-full border-2 ${i < pin.length ? 'border-[#2563EB] bg-[#2563EB]' : 'border-gray-300 bg-white'}`} />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button key={d} type="button" onClick={() => addDigit(d)} className="h-12 rounded-full bg-white text-lg font-black text-gray-900 shadow-sm hover:bg-gray-100 cursor-pointer">{d}</button>
              ))}
              <button type="button" onClick={() => setPin('')} className="h-12 rounded-full bg-white text-sm font-bold text-gray-800 hover:bg-gray-100 cursor-pointer">Clear</button>
              <button type="button" onClick={() => addDigit('0')} className="h-12 rounded-full bg-white text-lg font-black text-gray-900 shadow-sm hover:bg-gray-100 cursor-pointer">0</button>
              <button type="button" onClick={() => setPin(pin.slice(0, -1))} aria-label="Delete last digit" className="h-12 rounded-full bg-white text-lg font-black text-gray-900 hover:bg-gray-100 cursor-pointer">←</button>
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onCancel} className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">Cancel</button>
          <button type="button" disabled={busy} onClick={submit} className="flex-1 rounded-xl bg-[#2563EB] py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
            {busy ? 'Approving…' : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
