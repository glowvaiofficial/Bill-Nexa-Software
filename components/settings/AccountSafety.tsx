"use client";

import React, { useState } from 'react';
import { Download, LogOut, ShieldCheck, Loader2 } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { auth, db, collection, doc, getDoc, getDocs, query, where } from '@/lib/firebase';

// Everything an owner needs to keep a copy of their outlet. Staff records are left out
// because they hold PIN hashes, and transient table sessions are not part of the business data.
const BACKUP_COLLECTIONS = [
  'orders',
  'menu_categories',
  'menu_items',
  'customers',
  'raw_materials',
  'expenses',
  'employees',
  'cash_drawer',
  'products',
  'batches',
  'purchases',
  'suppliers',
  'returns',
  'due_payments',
  'coupons',
  'loyalty',
  'campaigns',
  'kitchen_tickets',
  'shifts',
  'shift_logs',
  'voids',
  'stock_logs',
  'floor_tables',
];

export function AccountSafety() {
  const { userProfile, dataOwnerId, activeStaff, logoutUser } = useAppState();
  const [backingUp, setBackingUp] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [message, setMessage] = useState('');

  // Only the owner account can back up everything or sign out every device.
  const isOwner = !!dataOwnerId && (!activeStaff || activeStaff.role === 'owner');
  if (!isOwner) return null;

  const downloadBackup = async () => {
    setBackingUp(true);
    setMessage('');
    const uid = dataOwnerId as string;
    const data: Record<string, unknown[]> = {};
    const failed: string[] = [];
    try {
      for (const name of BACKUP_COLLECTIONS) {
        try {
          const snap = await getDocs(query(collection(db, name), where('owner_id', '==', uid)));
          data[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        } catch (err) {
          console.warn(`Backup notice for ${name}:`, err);
          failed.push(name);
        }
      }
      const profile = await getDoc(doc(db, 'users', uid));
      const outlet = await getDoc(doc(db, 'public_outlets', uid));
      const payload = {
        exported_at: new Date().toISOString(),
        outlet_uid: uid,
        restaurant_name: userProfile?.restaurant_name || '',
        profile: profile.exists() ? profile.data() : null,
        public_outlet: outlet.exists() ? outlet.data() : null,
        collections: data,
        skipped_collections: failed,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const day = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `${(userProfile?.restaurant_name || 'outlet').replace(/[^a-z0-9]+/gi, '_')}_backup_${day}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage(failed.length
        ? `Backup downloaded. These could not be included: ${failed.join(', ')}.`
        : 'Backup downloaded.');
    } catch (err) {
      console.error(err);
      setMessage('Backup failed. Check your connection and try again.');
    } finally {
      setBackingUp(false);
    }
  };

  const signOutEverywhere = async () => {
    if (!window.confirm('Sign out of every device, including this one? You will need to sign in again everywhere.')) return;
    setSigningOut(true);
    setMessage('');
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('No active session');
      const res = await fetch('/api/revoke-sessions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Could not sign out other devices.');
      }
      await logoutUser();
    } catch (err: any) {
      console.error(err);
      setMessage(err?.message || 'Could not sign out other devices. Try again.');
      setSigningOut(false);
    }
  };

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-xs space-y-5">
      <div className="border-b border-[#E5E7EB] pb-3">
        <h2 className="flex items-center gap-2 font-bold text-base text-[#111827]"><ShieldCheck className="h-5 w-5 text-[#2563EB]" /> Your Data & Account</h2>
        <p className="text-xs text-gray-500">Keep a copy of your outlet&apos;s data, and sign out of devices you no longer use.</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
        <div>
          <p className="text-xs font-bold text-gray-900">Download a full backup</p>
          <p className="text-[11px] text-gray-500">A JSON file with your orders, menu, customers, stock, expenses, loyalty and campaigns. Staff PINs are not included.</p>
        </div>
        <button type="button" onClick={downloadBackup} disabled={backingUp} className="flex shrink-0 items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
          {backingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {backingUp ? 'Preparing…' : 'Download backup'}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
        <div>
          <p className="text-xs font-bold text-red-900">Sign out of every device</p>
          <p className="text-[11px] text-red-800">Use this if you lose a phone or a shared tablet should not stay signed in. Staff logins are turned off separately from the staff page.</p>
        </div>
        <button type="button" onClick={signOutEverywhere} disabled={signingOut} className="flex shrink-0 items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer">
          {signingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
          {signingOut ? 'Signing out…' : 'Sign out everywhere'}
        </button>
      </div>

      {message && <p className="text-xs font-bold text-gray-700">{message}</p>}
    </div>
  );
}
