'use client';

import React, { useState } from 'react';
import { Percent } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { db, doc, updateDoc } from '@/lib/firebase';

// Owner sets how much a cashier may discount on their own. Anything above this needs a manager's PIN.
// Leave it empty for no limit (staff discount freely). The server and firestore.rules enforce it.
export function DiscountLimitSetting() {
  const { userProfile, dataOwnerId } = useAppState();
  const saved = typeof userProfile?.discount_limit === 'number' ? String(userProfile.discount_limit) : '';
  const [value, setValue] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const save = async () => {
    if (!dataOwnerId) return;
    setMessage('');
    const trimmed = value.trim();
    let limit: number | null = null;
    if (trimmed !== '') {
      const n = Number(trimmed);
      if (!Number.isFinite(n) || n < 0 || n > 1_000_000) {
        setMessage('Enter an amount from 0 to 1,000,000, or leave it empty for no limit.');
        return;
      }
      limit = Math.round(n);
    }
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', dataOwnerId), { discount_limit: limit });
      setValue(limit === null ? '' : String(limit));
      setMessage('Saved.');
    } catch {
      setMessage('Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-xs space-y-4">
      <div className="flex items-center space-x-2 border-b border-[#E5E7EB] pb-3">
        <Percent className="w-5 h-5 text-[#2563EB]" />
        <h2 className="font-bold text-base text-[#111827]">Staff discount limit</h2>
      </div>
      <p className="text-sm font-semibold text-gray-800">
        Cashiers can give a discount up to this amount on their own. A bigger discount needs a manager&apos;s PIN, and the
        order is refused without it. Leave it empty if you do not want a limit.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="discount-limit" className="block text-xs font-bold text-gray-800 mb-1">Limit per bill (₹)</label>
          <input
            id="discount-limit"
            type="number"
            inputMode="numeric"
            min={0}
            value={value}
            placeholder="No limit"
            onChange={(e) => setValue(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving || value.trim() === saved}
          className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving…' : 'Save discount limit'}
        </button>
        {message && <span className="text-sm font-semibold text-gray-800">{message}</span>}
      </div>
    </div>
  );
}
