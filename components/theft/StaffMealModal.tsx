'use client';

import React, { useState } from 'react';
import { auth } from '@/lib/firebase';
import { useAppState } from '@/lib/store';
import { voidNeedsApproval } from '@/lib/theftPolicy';
import { ManagerPinModal } from '@/components/theft/ManagerPinModal';

// Records a meal given to staff. The shift summary totals these. Bigger outlets need a manager PIN (see the server route).

export function StaffMealModal({ onClose, onRecorded }: { onClose: () => void; onRecorded: (message: string) => void }) {
  const { userProfile } = useAppState();
  const [items, setItems] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<{ items: string; amount: number } | null>(null);

  const needsPin = voidNeedsApproval(userProfile);

  const post = async (payload: Record<string, unknown>) => {
    const token = await auth.currentUser?.getIdToken();
    const res = await fetch('/api/theft/staff-meal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify(payload),
    });
    return res;
  };

  const submit = async () => {
    setError('');
    const amt = Number(amount);
    if (!items.trim()) return setError('Describe the meal.');
    if (!Number.isFinite(amt) || amt <= 0) return setError('Enter the value of the meal.');
    if (needsPin) {
      setPending({ items: items.trim(), amount: amt });
      return;
    }
    const res = await post({ items: items.trim(), amount: amt });
    if (res.ok) return onRecorded(`Staff meal of ₹${amt} recorded.`);
    const data = await res.json().catch(() => ({}));
    setError(data.error || 'The meal could not be recorded.');
  };

  const field = 'w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900';

  if (pending) {
    return (
      <ManagerPinModal
        title="Manager approval for staff meal"
        message={`Record a staff meal of ₹${pending.amount} (${pending.items}). A manager or the owner must approve it.`}
        endpoint="/api/theft/staff-meal"
        payload={pending}
        submitLabel="Approve and record"
        onApproved={() => {
          setPending(null);
          onRecorded(`Staff meal of ₹${pending.amount} recorded.`);
        }}
        onCancel={() => setPending(null)}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="staff-meal-title" className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
        <h2 id="staff-meal-title" className="text-base font-black text-[#111827]">Staff meal</h2>
        {error && <div role="alert" className="rounded-xl border-2 border-red-400 bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{error}</div>}
        <div>
          <label htmlFor="meal-items" className="mb-1 block text-xs font-bold text-gray-800">What was served</label>
          <input id="meal-items" value={items} maxLength={200} onChange={(e) => setItems(e.target.value)} placeholder="e.g. 2 thalis" className={field} />
        </div>
        <div>
          <label htmlFor="meal-amount" className="mb-1 block text-xs font-bold text-gray-800">Value (₹)</label>
          <input id="meal-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, '').slice(0, 9))} className={field} />
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5 text-sm font-bold text-gray-800 hover:bg-gray-50 cursor-pointer">Cancel</button>
          <button type="button" onClick={submit} className="flex-1 rounded-xl bg-[#2563EB] py-2.5 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer">Record</button>
        </div>
      </div>
    </div>
  );
}
