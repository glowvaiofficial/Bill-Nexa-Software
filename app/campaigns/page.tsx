"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, collection, query, where, onSnapshot, doc, setDoc, updateDoc, deleteDoc } from '@/lib/firebase';
import type { Campaign } from '@/types';
import { MessageCircle, Check, Trash2 } from 'lucide-react';

type Recipient = { phone: string; name: string };

const fill = (tpl: string, r: { name: string; points?: number }, outlet: string) =>
  tpl
    .replace(/\{name\}/g, r.name || 'there')
    .replace(/\{points\}/g, String(r.points ?? 0))
    .replace(/\{outlet\}/g, outlet);

export default function CampaignsPage() {
  const { loyalty, customers, userProfile, dataOwnerId, activeStaff } = useAppState();
  const outlet = userProfile?.restaurant_name || 'our restaurant';
  const canManage = !activeStaff || activeStaff.role === 'owner' || activeStaff.role === 'manager';

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('Hi {name}, thank you for dining with {outlet}! You have {points} points. Visit us this week for a treat.');
  const [useLoyalty, setUseLoyalty] = useState(true);
  const [useKhata, setUseKhata] = useState(false);
  const [minVisits, setMinVisits] = useState('0');
  const [sentPhones, setSentPhones] = useState<Set<string>>(new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!dataOwnerId) return;
    const unsub = onSnapshot(query(collection(db, 'campaigns'), where('owner_id', '==', dataOwnerId)), (s) => {
      const list: Campaign[] = []; s.forEach((d) => list.push({ id: d.id, ...d.data() } as Campaign));
      setCampaigns(list.sort((a, b) => b.created_at.localeCompare(a.created_at)));
    });
    return () => unsub();
  }, [dataOwnerId]);

  const audience = useMemo(() => {
    const map = new Map<string, { phone: string; name: string; points: number }>();
    if (useLoyalty) {
      loyalty.filter((m) => m.visits >= Number(minVisits || 0)).forEach((m) =>
        map.set(m.phone, { phone: m.phone, name: m.name, points: m.points }));
    }
    if (useKhata) {
      customers.filter((c) => c.phone).forEach((c) => {
        const digits = c.phone.replace(/\D/g, '').slice(-10);
        if (!map.has(digits)) map.set(digits, { phone: digits, name: c.name, points: 0 });
      });
    }
    return Array.from(map.values()).filter((r) => /^[6-9]\d{9}$/.test(r.phone));
  }, [loyalty, customers, useLoyalty, useKhata, minVisits]);

  const flash = (t: string) => { setMsg(t); setTimeout(() => setMsg(''), 3000); };

  const saveCampaign = async () => {
    if (!dataOwnerId) return;
    if (!title.trim()) return flash('Give the campaign a name.');
    if (!message.trim()) return flash('Write a message.');
    if (audience.length === 0) return flash('No customers with a valid mobile number match this audience.');
    const id = `cmp-${Date.now()}`;
    await setDoc(doc(db, 'campaigns', id), {
      owner_id: dataOwnerId,
      title: title.trim(),
      message,
      audience: [useLoyalty && 'loyalty members', useKhata && 'khata customers'].filter(Boolean).join(' + '),
      recipients: audience.map((r) => ({ phone: r.phone, name: r.name, sent_at: null })),
      created_at: new Date().toISOString(),
    });
    setTitle('');
    flash(`Campaign saved for ${audience.length} customers.`);
  };

  const openCampaign = (c: Campaign) => {
    setActiveId(c.id);
    setSentPhones(new Set(c.recipients.filter((r) => r.sent_at).map((r) => r.phone)));
  };

  const markSent = async (c: Campaign, phone: string) => {
    const next = c.recipients.map((r) => (r.phone === phone ? { ...r, sent_at: new Date().toISOString() } : r));
    setSentPhones(new Set([...sentPhones, phone]));
    await updateDoc(doc(db, 'campaigns', c.id), { recipients: next });
  };

  const removeCampaign = (c: Campaign) => { if (confirm(`Delete "${c.title}"?`)) deleteDoc(doc(db, 'campaigns', c.id)); };

  const active = campaigns.find((c) => c.id === activeId) || null;
  const field = 'w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-nx-blue focus:outline-none';

  return (
    <div className="space-y-6 font-sans text-nx-ink">
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-xl font-bold">WhatsApp Campaigns</h1>
        <p className="text-xs text-gray-500">Send an offer to your regulars. Each message opens in WhatsApp with the text filled in, and you tap send. Only message customers who have agreed to hear from you.</p>
      </div>

      {msg && <p className="rounded-xl bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">{msg}</p>}

      {canManage && (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">New campaign</p>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Campaign name, e.g. Weekend biryani offer" className={field} />
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} className={field} />
            <p className="text-[11px] text-gray-500">Use {'{name}'}, {'{points}'} and {'{outlet}'} to personalise.</p>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={useLoyalty} onChange={(e) => setUseLoyalty(e.target.checked)} /> Loyalty members</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={useKhata} onChange={(e) => setUseKhata(e.target.checked)} /> Khata customers</label>
              <label className="flex items-center gap-2">Min visits <input value={minVisits} onChange={(e) => setMinVisits(e.target.value.replace(/\D/g, ''))} className="w-14 rounded-lg border border-gray-300 px-2 py-1" /></label>
            </div>
            <div className="rounded-xl bg-gray-50 p-3 text-sm">
              <p className="font-semibold">{audience.length} recipient{audience.length === 1 ? '' : 's'}</p>
              {audience[0] && <p className="mt-1 text-xs text-gray-600">Preview: “{fill(message, { name: audience[0].name, points: audience[0].points }, outlet)}”</p>}
            </div>
            <button type="button" onClick={saveCampaign} className="inline-flex items-center gap-2 rounded-xl bg-nx-blue px-4 py-2.5 text-sm font-semibold text-white">Save campaign</button>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">Campaigns ({campaigns.length})</p>
            {campaigns.length === 0 ? <p className="mt-4 text-sm text-gray-500">No campaigns yet.</p> : (
              <ul className="mt-3 divide-y divide-gray-100">
                {campaigns.map((c) => {
                  const sent = c.recipients.filter((r) => r.sent_at).length;
                  return (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                      <button type="button" onClick={() => openCampaign(c)} className="text-left">
                        <p className="font-semibold">{c.title}</p>
                        <p className="text-xs text-gray-500">{c.audience} · {sent} of {c.recipients.length} sent · {new Date(c.created_at).toLocaleDateString('en-IN')}</p>
                      </button>
                      <button type="button" onClick={() => removeCampaign(c)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {active && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-bold">{active.title}</p>
            <p className="text-xs text-gray-500">{sentPhones.size} of {active.recipients.length} sent</p>
          </div>
          <ul className="divide-y divide-gray-100">
            {active.recipients.map((r) => {
              const text = fill(active.message, { name: r.name, points: loyalty.find((m) => m.phone === r.phone)?.points }, outlet);
              const done = sentPhones.has(r.phone);
              return (
                <li key={r.phone} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold">{r.name || 'Customer'}</p>
                    <p className="font-mono text-xs text-gray-500">{r.phone}</p>
                  </div>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700"><Check className="h-4 w-4" />Sent</span>
                  ) : (
                    <a
                      href={`https://wa.me/91${r.phone}?text=${encodeURIComponent(text)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => markSent(active, r.phone)}
                      className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-3 py-2 text-sm font-semibold text-white"
                    >
                      <MessageCircle className="h-4 w-4" />Send on WhatsApp
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
