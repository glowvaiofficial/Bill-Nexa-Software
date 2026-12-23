"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, query, where, getDocs, onSnapshot, doc, setDoc, deleteDoc } from '@/lib/firebase';
import { Copy, Link2, Unlink, Building2 } from 'lucide-react';

const money = (n: number) => `₹${(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const todayKey = () => new Date().toLocaleDateString('en-CA');
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA');

interface Link { id: string; branch_uid: string; group_owner_uid: string; name: string; created_at: string }

export default function BranchesPage() {
  const { dataOwnerId, userProfile, activeStaff } = useAppState();
  const myId = dataOwnerId || '';
  const outletName = userProfile?.restaurant_name || 'This outlet';
  const isOwnerRole = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';

  const [myLink, setMyLink] = useState<Link | null>(null);
  const [joinId, setJoinId] = useState('');
  const [groupLinks, setGroupLinks] = useState<Link[]>([]);
  const [branchData, setBranchData] = useState<Record<string, { bills: number; sales: number; cash: number; returns: number }>>({});
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);

  // This branch: is it linked to a group owner?
  useEffect(() => {
    if (!myId) return;
    const unsub = onSnapshot(doc(db, 'branch_links', myId), (s) => setMyLink(s.exists() ? ({ id: s.id, ...s.data() } as Link) : null),
      () => setMyLink(null));
    return () => unsub();
  }, [myId]);

  // This account as a group owner: which branches linked to me?
  useEffect(() => {
    if (!myId) return;
    const unsub = onSnapshot(query(collection(db, 'branch_links'), where('group_owner_uid', '==', myId)), (s) => {
      const list: Link[] = []; s.forEach((d) => list.push({ id: d.id, ...d.data() } as Link));
      setGroupLinks(list);
    }, () => setGroupLinks([]));
    return () => unsub();
  }, [myId]);

  // Consolidated figures for today, read from each linked branch's bills and cash.
  useEffect(() => {
    if (groupLinks.length === 0) { setBranchData({}); return; }
    let cancelled = false;
    (async () => {
      const out: Record<string, { bills: number; sales: number; cash: number; returns: number }> = {};
      for (const l of groupLinks) {
        try {
          const [ords, cash, rets] = await Promise.all([
            getDocs(query(collection(db, 'orders'), where('owner_id', '==', l.branch_uid))),
            getDocs(query(collection(db, 'cash_drawer'), where('owner_id', '==', l.branch_uid))),
            getDocs(query(collection(db, 'returns'), where('owner_id', '==', l.branch_uid))),
          ]);
          const today = todayKey();
          const todays = ords.docs.map((d) => d.data()).filter((o: any) => !o.is_deleted && dayOf(o.created_at) === today);
          out[l.branch_uid] = {
            bills: todays.length,
            sales: todays.reduce((s: number, o: any) => s + (o.total || 0), 0),
            cash: cash.docs.map((d) => d.data()).filter((c: any) => c.type === 'in' && dayOf(c.date) === today).reduce((s: number, c: any) => s + (c.amount || 0), 0),
            returns: rets.docs.map((d) => d.data()).filter((r: any) => dayOf(r.created_at) === today).reduce((s: number, r: any) => s + (r.total || 0), 0),
          };
        } catch (e) {
          console.warn('Branch read notice:', e);
        }
      }
      if (!cancelled) setBranchData(out);
    })();
    return () => { cancelled = true; };
  }, [groupLinks]);

  const totals = useMemo(() => Object.values(branchData).reduce(
    (t, b) => ({ bills: t.bills + b.bills, sales: t.sales + b.sales, cash: t.cash + b.cash, returns: t.returns + b.returns }),
    { bills: 0, sales: 0, cash: 0, returns: 0 }), [branchData]);

  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(''), 3500); };

  const copyId = async () => {
    await navigator.clipboard.writeText(myId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const join = async () => {
    const target = joinId.trim();
    if (!myId || !isOwnerRole) return flash('Only the owner or a manager can link this outlet.');
    if (!target || target === myId) return flash('Enter the Outlet ID of the group owner.');
    await setDoc(doc(db, 'branch_links', myId), {
      branch_uid: myId,
      group_owner_uid: target,
      name: outletName,
      created_at: new Date().toISOString(),
    });
    setJoinId('');
    flash('Linked. The group owner can now see this branch’s totals.');
  };

  const leave = async () => {
    if (!myId) return;
    if (confirm('Stop sharing this branch with the group owner?')) {
      await deleteDoc(doc(db, 'branch_links', myId));
      flash('Link cancelled. The group owner can no longer see this branch.');
    }
  };



  const field = 'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">Multiple Branches</h1>
        <p className="text-xs text-gray-500">Each branch keeps its own account and data. A branch shares its figures only when it chooses to link to a group owner, and it can stop at any time.</p>
      </div>

      {msg && <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">{msg}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-gray-500"><Building2 className="h-4 w-4" />This outlet</p>
          <p className="font-semibold">{outletName}</p>
          <div>
            <p className="text-[11px] text-gray-500">Outlet ID (give this to your group owner)</p>
            <div className="mt-1 flex items-center gap-2">
              <code className="break-all rounded-lg bg-gray-100 px-3 py-2 text-xs">{myId || 'Loading…'}</code>
              {myId && <button type="button" onClick={copyId} className="rounded-lg bg-nx-blue px-3 py-2 text-xs font-bold text-white"><Copy className="inline h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}</button>}
            </div>
          </div>

          {myLink ? (
            <div className="space-y-3 rounded-xl bg-emerald-50 p-4 text-sm">
              <p className="font-semibold text-emerald-900">Shared with a group owner.</p>
              <p className="text-xs text-emerald-800">Group owner ID: <span className="font-mono">{myLink.group_owner_uid}</span></p>
              {isOwnerRole && (
                <button type="button" onClick={leave} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-red-700"><Unlink className="h-3.5 w-3.5" /> Stop sharing</button>
              )}
            </div>
          ) : isOwnerRole ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">Are you a branch of a larger group? Enter your group owner&rsquo;s Outlet ID to share this branch&rsquo;s figures with them.</p>
              <input value={joinId} onChange={(e) => setJoinId(e.target.value.trim())} placeholder="Group owner’s Outlet ID" className={field} />
              <button type="button" onClick={join} className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white"><Link2 className="h-4 w-4" />Link this branch</button>
            </div>
          ) : null}
        </div>

        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Group totals today</p>
          {groupLinks.length === 0 ? (
            <p className="text-sm text-gray-500">No branches have linked to this outlet yet. Ask each branch to enter your Outlet ID.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-xl bg-gray-50 p-3"><p className="text-[11px] text-gray-500">Branches</p><p className="text-xl font-black">{groupLinks.length}</p></div>
                <div className="rounded-xl bg-gray-50 p-3"><p className="text-[11px] text-gray-500">Bills</p><p className="text-xl font-black">{totals.bills}</p></div>
                <div className="rounded-xl bg-gray-50 p-3"><p className="text-[11px] text-gray-500">Sales</p><p className="text-xl font-black">{money(totals.sales)}</p></div>
                <div className="rounded-xl bg-gray-50 p-3"><p className="text-[11px] text-gray-500">Net of refunds</p><p className="text-xl font-black">{money(totals.sales - totals.returns)}</p></div>
              </div>
              <table className="w-full text-sm">
                <thead className="text-left text-[11px] uppercase text-gray-500">
                  <tr><th className="py-2">Branch</th><th className="text-right">Bills</th><th className="text-right">Sales</th><th className="text-right">Cash in</th></tr>
                </thead>
                <tbody>
                  {groupLinks.map((l) => {
                    const b = branchData[l.branch_uid];
                    return (
                      <tr key={l.id} className="border-t border-gray-100">
                        <td className="py-2 font-semibold">{l.name || l.branch_uid.slice(0, 8)}</td>
                        <td className="text-right">{b?.bills ?? '—'}</td>
                        <td className="text-right">{b ? money(b.sales) : '—'}</td>
                        <td className="text-right">{b ? money(b.cash) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="text-xs text-gray-500">Branches can stop sharing at any time from their own Multiple Branches page.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
