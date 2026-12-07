'use client';

import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { db, doc, updateDoc } from '@/lib/firebase';
import { VOID_APPROVAL_MODES, VOID_APPROVAL_LABEL, VoidApprovalMode, voidNeedsApproval } from '@/lib/theftPolicy';

// Owner choice for whether staff need a manager's PIN to void a bill. "Automatic" follows the outlet
// size. The server checks this setting, so changing it here changes what staff are asked for.
export function VoidApprovalSetting() {
  const { userProfile, dataOwnerId } = useAppState();
  const current = (VOID_APPROVAL_MODES as readonly string[]).includes(userProfile?.void_approval || '')
    ? (userProfile?.void_approval as VoidApprovalMode)
    : 'auto';
  const [mode, setMode] = useState<VoidApprovalMode>(current);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const needsApprovalNow = voidNeedsApproval({ ...userProfile, void_approval: mode });

  const save = async () => {
    if (!dataOwnerId) return;
    setSaving(true);
    setMessage('');
    try {
      await updateDoc(doc(db, 'users', dataOwnerId), { void_approval: mode });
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
        <ShieldCheck className="w-5 h-5 text-[#2563EB]" />
        <h2 className="font-bold text-base text-[#111827]">Bill void approval</h2>
      </div>
      <p className="text-sm font-semibold text-gray-800">
        Decide whether staff need a manager&apos;s PIN to void a bill. Small outlets can run without it. Bigger places
        such as restaurants, bars and outlets with 10 or more tables are asked for a manager PIN automatically.
        Every void is recorded in Theft Control either way.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="void-approval-mode" className="block text-xs font-bold text-gray-800 mb-1">Staff void rule</label>
          <select
            id="void-approval-mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as VoidApprovalMode)}
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-900"
          >
            {VOID_APPROVAL_MODES.map((m) => <option key={m} value={m}>{VOID_APPROVAL_LABEL[m]}</option>)}
          </select>
        </div>
        <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-700">Right now</p>
          <p className="text-sm font-bold text-[#111827]">
            {needsApprovalNow ? 'Staff need a manager PIN to void.' : 'Staff can void without a PIN.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving || mode === current}
          className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving…' : 'Save void rule'}
        </button>
        {message && <span className="text-sm font-semibold text-gray-800">{message}</span>}
      </div>
    </div>
  );
}
