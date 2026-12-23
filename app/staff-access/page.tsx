"use client";

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, auth, collection, doc, updateDoc, onSnapshot, query, where } from '@/lib/firebase';
import { StaffRole, ROLE_LABEL } from '@/lib/staff';
import {
  PERMISSION_ACTIONS,
  PERMISSION_LABEL,
  PERMISSION_ROLES,
  PermissionAction,
  PermissionRole,
  isEditableCell,
  roleCan,
} from '@/lib/staffPermissions';
import { UserPlus, Trash2, PowerOff, Power, KeyRound } from 'lucide-react';
import { AlertSettingsPanel } from '@/components/settings/AlertSettingsPanel';
import { AuditLogTable } from '@/components/theft/AuditLogTable';

// Staff are managed by the server: the browser cannot write the staff records itself, so no one can give themselves a
// role or choose another person's PIN. Throws an Error with a message the owner can read.
async function manageStaff(action: string, payload: Record<string, unknown> = {}): Promise<any> {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch('/api/staff/manage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
    body: JSON.stringify({ action, ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not save. Try again.');
  return data;
}

type Tab = 'members' | 'permissions' | 'alerts' | 'audit';

export default function StaffSecurityPage() {
  const { userProfile, activeStaff } = useAppState();
  const [tab, setTab] = useState<Tab>('members');
  // The sidebar's Audit Log link opens this page on the audit tab.
  React.useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    if (requested === 'audit' || requested === 'alerts') setTab(requested);
  }, []);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<StaffRole>('cashier');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [all, setAll] = useState<any[]>([]);
  const [saved, setSaved] = useState('');
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [resetPin, setResetPin] = useState('');
  const [matrixMessage, setMatrixMessage] = useState('');
  const [editFor, setEditFor] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<StaffRole>('cashier');
  const [activityFor, setActivityFor] = useState<string | undefined>(undefined);

  const startEdit = (m: any) => {
    setEditFor(m.id);
    setEditName(m.name || '');
    setEditPhone(m.phone || '');
    setEditRole((m.role || 'cashier') as StaffRole);
    setError('');
  };

  const saveEdit = async (m: any) => {
    setError('');
    if (!editName.trim()) return setError('Enter a name.');
    const digits = editPhone.replace(/\D/g, '');
    if (digits && !/^[6-9]\d{9}$/.test(digits.slice(-10))) return setError('Enter a valid 10-digit mobile number, or leave it empty.');
    try {
      await manageStaff('update', { id: m.id, name: editName.trim(), phone: digits ? digits.slice(-10) : '', role: editRole });
      setEditFor(null);
      setSaved(`${editName.trim()} updated.`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const openActivity = (m: any) => {
    setActivityFor(m.name);
    setTab('audit');
  };

  const uid = userProfile?.uid;

  const [links, setLinks] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (!uid) return;
    const unsub = onSnapshot(query(collection(db, 'staff'), where('owner_id', '==', uid)), (snap: any) => {
      const list: any[] = [];
      snap.forEach((d: any) => list.push({ id: d.id, ...d.data() }));
      setAll(list.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
    });
    // Login links live apart from the staff records, readable by the owner's own session only.
    const unsubLinks = onSnapshot(query(collection(db, 'staff_links'), where('owner_id', '==', uid)), (snap: any) => {
      const next: Record<string, string> = {};
      snap.forEach((d: any) => { next[d.id] = d.data().login_code; });
      setLinks(next);
    }, () => {});
    return () => { unsub(); unsubLinks(); };
  }, [uid]);

  // Staff created before this change still carry a PIN hash and login code on their record. Move them to the server once.
  const migrated = React.useRef(false);
  React.useEffect(() => {
    if (migrated.current || !all.some((m) => m.pin_hash !== undefined || m.login_code !== undefined)) return;
    migrated.current = true;
    manageStaff('migrate').catch(() => { migrated.current = false; });
  }, [all]);

  const addStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!uid) return;
    if (!name.trim()) return setError('Enter a name.');
    if (!/^\d{4}$/.test(pin)) return setError('PIN must be exactly 4 digits.');
    const digits = phone.replace(/\D/g, '');
    if (digits && !/^[6-9]\d{9}$/.test(digits.slice(-10))) return setError('Enter a valid 10-digit mobile number, or leave it empty.');
    try {
      await manageStaff('create', { name: name.trim(), role, phone: digits ? digits.slice(-10) : '', pin });
      setName(''); setPhone(''); setPin(''); setRole('cashier');
      setSaved(`${name.trim()} added as ${ROLE_LABEL[role]}.`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const saveResetPin = async (m: any) => {
    setError('');
    if (!uid) return;
    if (!/^\d{4}$/.test(resetPin)) return setError('PIN must be exactly 4 digits.');
    try {
      await manageStaff('set-pin', { id: m.id, pin: resetPin });
      setResetFor(null);
      setResetPin('');
      setSaved(`PIN changed for ${m.name}.`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const codeOf = (m: any): string | undefined => links[m.id] ?? m.login_code;
  const linkFor = (m: any) => (typeof window !== 'undefined' ? `${window.location.origin}/staff/${codeOf(m)}` : '');
  const [copied, setCopied] = useState<string | null>(null);
  const copyLink = async (m: any) => {
    await navigator.clipboard.writeText(linkFor(m));
    setCopied(m.id);
    setTimeout(() => setCopied(null), 1500);
  };
  const regenerate = async (m: any) => {
    if (!confirm(`Make a new link for ${m.name}? The old link stops working.`)) return;
    try {
      await manageStaff('new-link', { id: m.id });
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggle = async (m: any) => {
    try {
      await manageStaff('set-active', { id: m.id, active: !m.active });
    } catch (err: any) {
      setError(err.message);
    }
  };
  const remove = async (m: any) => {
    if (!confirm(`Remove ${m.name}? Their past orders keep their name.`)) return;
    try {
      await manageStaff('remove', { id: m.id });
    } catch (err: any) {
      setError(err.message);
    }
  };

  // The matrix: the stored value if the owner has set one, otherwise the default for the role.
  const cell = (r: PermissionRole, a: PermissionAction) => roleCan(userProfile?.role_permissions, r, a);

  const toggleCell = async (r: PermissionRole, a: PermissionAction) => {
    if (!uid || !isEditableCell(r, a)) return;
    setMatrixMessage('');
    // Write the whole matrix for the editable roles, so every cell is stored explicitly from now on.
    const next: Record<string, Record<string, boolean>> = {};
    for (const role of PERMISSION_ROLES.filter((x) => x !== 'owner')) {
      next[role] = {};
      for (const action of PERMISSION_ACTIONS) {
        next[role][action] = role === r && action === a ? !cell(role, action) : cell(role, action);
      }
    }
    try {
      await updateDoc(doc(db, 'users', uid), { role_permissions: next });
      setMatrixMessage('Saved. The change applies to every new action from now on.');
    } catch {
      setMatrixMessage('Could not save this change. Try again.');
    }
  };

  const field = 'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';
  const tabBtn = (t: Tab, label: string) => (
    <button
      type="button"
      onClick={() => setTab(t)}
      className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === t ? 'bg-nx-blue text-white' : 'bg-gray-100 text-gray-800 hover:bg-gray-200'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">Staff &amp; Security</h1>
        <p className="text-xs text-gray-600">Give each person a PIN and a role. Staff pick their name and enter their PIN to work. Each bill records who took it.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabBtn('members', 'Staff Members')}
        {tabBtn('permissions', 'Roles & Permissions')}
        {tabBtn('alerts', 'Alert Settings')}
        {tabBtn('audit', 'Audit Log')}
      </div>

      {tab === 'members' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <form onSubmit={addStaff} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Add a person</p>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={field} />
            <select value={role} onChange={(e) => setRole(e.target.value as StaffRole)} className={field}>
              <option value="cashier">Cashier — billing, cash drawer, reports</option>
              <option value="waiter">Waiter — tables and orders only</option>
              <option value="kitchen">Kitchen — kitchen display only</option>
              <option value="manager">Manager — everything except owner-only areas</option>
              <option value="owner">Owner — full access</option>
            </select>
            <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, '').slice(0, 15))} inputMode="tel" placeholder="Mobile number (optional)" className={field} />
            <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="4-digit PIN" className={field} />
            {error && <p className="text-sm text-red-600">{error}</p>}
            {saved && <p className="text-sm text-emerald-700">{saved}</p>}
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white"><UserPlus className="h-4 w-4" />Add person</button>
            <p className="text-[11px] text-gray-600">Once staff exist, the POS asks who is working. Add yourself as Owner so you can sign in to the POS with your PIN too.</p>
          </form>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Team ({all.length})</p>
            {all.length === 0 ? (
              <p className="mt-4 text-sm text-gray-600">No staff yet. Until you add someone, the POS works without a PIN.</p>
            ) : (
              <ul className="mt-4 divide-y divide-gray-100">
                {all.map((m) => (
                  <li key={m.id} className="py-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{m.name} {activeStaff?.id === m.id && <span className="ml-2 text-[11px] text-emerald-700">working now</span>}</p>
                        <p className="text-xs text-gray-600">{ROLE_LABEL[m.role as StaffRole]} · {m.active ? 'Active' : 'Paused'}{m.phone ? ` · ${m.phone}` : ''}</p>
                        {!codeOf(m) && (
                          <button type="button" onClick={() => regenerate(m)} className="mt-2 text-[11px] font-bold text-nx-blue">Create login link</button>
                        )}
                        {codeOf(m) && (
                          <div className="mt-2 flex items-center gap-2">
                            <code className="max-w-[220px] truncate rounded bg-gray-100 px-2 py-1 text-[11px]">/staff/{codeOf(m)}</code>
                            <button type="button" onClick={() => copyLink(m)} className="text-[11px] font-bold text-nx-blue">{copied === m.id ? 'Copied' : 'Copy link'}</button>
                            <button type="button" onClick={() => regenerate(m)} className="text-[11px] text-gray-600 hover:text-nx-blue">New link</button>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => startEdit(m)} className="rounded-lg px-2 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100 cursor-pointer">Edit</button>
                        <button type="button" onClick={() => openActivity(m)} className="rounded-lg px-2 py-1 text-xs font-bold text-gray-700 hover:bg-gray-100 cursor-pointer">Activity</button>
                        <button type="button" onClick={() => { setResetFor(resetFor === m.id ? null : m.id); setResetPin(''); }} className="rounded-lg p-2 text-gray-700 hover:bg-gray-100" title="Reset PIN"><KeyRound className="h-4 w-4" /></button>
                        <button type="button" onClick={() => toggle(m)} className="rounded-lg p-2 text-gray-700 hover:bg-gray-100" title={m.active ? 'Pause' : 'Reactivate'}>{m.active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}</button>
                        <button type="button" onClick={() => remove(m)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" title="Remove"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                    {editFor === m.id && (
                      <div className="mt-3 grid gap-2 rounded-xl bg-gray-50 p-3 sm:grid-cols-3">
                        <input aria-label="Name" value={editName} onChange={(e) => setEditName(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                        <input aria-label="Mobile number" inputMode="tel" value={editPhone} onChange={(e) => setEditPhone(e.target.value.replace(/[^\d+ ]/g, '').slice(0, 15))} placeholder="Mobile (optional)" className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                        <select aria-label="Role" value={editRole} onChange={(e) => setEditRole(e.target.value as StaffRole)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
                          <option value="cashier">Cashier</option>
                          <option value="waiter">Waiter</option>
                          <option value="kitchen">Kitchen</option>
                          <option value="manager">Manager</option>
                        </select>
                        <div className="flex gap-2 sm:col-span-3">
                          <button type="button" onClick={() => saveEdit(m)} className="rounded-lg bg-nx-blue px-3 py-2 text-xs font-bold text-white">Save details</button>
                          <button type="button" onClick={() => setEditFor(null)} className="text-xs font-bold text-gray-700">Cancel</button>
                        </div>
                      </div>
                    )}
                    {resetFor === m.id && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 p-3">
                        <input value={resetPin} onChange={(e) => setResetPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="New 4-digit PIN" className="w-40 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                        <button type="button" onClick={() => saveResetPin(m)} className="rounded-lg bg-nx-blue px-3 py-2 text-xs font-bold text-white">Save PIN</button>
                        <button type="button" onClick={() => setResetFor(null)} className="text-xs font-bold text-gray-700">Cancel</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'alerts' && <AlertSettingsPanel />}

      {tab === 'audit' && <AuditLogTable initialStaff={activityFor} />}

      {tab === 'permissions' && (
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          <div>
            <h2 className="text-base font-bold">Roles &amp; Permissions</h2>
            <p className="text-xs text-gray-600">Tap a cell to allow or stop that action for a role. Owner rights and the owner-only actions can&apos;t be changed. Defaults match what each role can do today.</p>
          </div>
          {matrixMessage && <p className="text-sm font-semibold text-emerald-700">{matrixMessage}</p>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-gray-700">
                <tr className="border-b border-gray-200">
                  <th className="py-2 pr-3">Permission</th>
                  {PERMISSION_ROLES.map((r) => <th key={r} className="py-2 px-2 text-center">{ROLE_LABEL[r as StaffRole]}</th>)}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_ACTIONS.map((a) => (
                  <tr key={a} className="border-b border-gray-100">
                    <td className="py-2 pr-3 font-semibold text-gray-900">{PERMISSION_LABEL[a]}</td>
                    {PERMISSION_ROLES.map((r) => {
                      const on = cell(r, a);
                      const editable = isEditableCell(r, a);
                      return (
                        <td key={r} className="py-2 px-2 text-center">
                          <button
                            type="button"
                            disabled={!editable}
                            onClick={() => toggleCell(r, a)}
                            aria-label={`${ROLE_LABEL[r as StaffRole]}: ${PERMISSION_LABEL[a]} ${on ? 'allowed' : 'not allowed'}`}
                            className={`h-9 w-9 rounded-lg text-base font-black ${on ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'} ${editable ? 'hover:ring-2 hover:ring-nx-blue cursor-pointer' : 'cursor-not-allowed opacity-80'}`}
                          >
                            {on ? '✓' : '✕'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-gray-600">
            Owner-only actions are locked: deleting orders, changing prices, deleting menu items, viewing the audit log, managing staff and resetting the system.
            The owner column is always allowed.
          </p>
        </div>
      )}
    </div>
  );
}
