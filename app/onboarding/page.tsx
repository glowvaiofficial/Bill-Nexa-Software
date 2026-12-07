'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandMark } from '@/components/site/Site';
import { CheckCircle2, LogOut } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { auth } from '@/lib/firebase';
import {
  BUSINESS_TYPES,
  FIELD_LABEL,
  INDIAN_STATES,
  ORDER_TYPES,
  PAPER_WIDTHS,
  REQUIRED_FIELDS,
  SetupErrors,
  SetupField,
  validateOutletSetup,
} from '@/lib/outletSetup';

// Every field a POS needs on a bill. Each one is checked as the owner types, and again on save.
// The server runs the same checks before anything is stored.

type Form = {
  owner_name: string;
  email: string;
  phone: string;
  restaurant_name: string;
  business_type: string;
  address: string;
  state: string;
  fssai_no: string;
  gstin: string;
  gst_default_rate: string;
  order_types: string[];
  table_count: string;
  upi_id: string;
  paper_width: string;
};

const EMPTY: Form = {
  owner_name: '', email: '', phone: '', restaurant_name: '', business_type: '', address: '', state: '',
  fssai_no: '', gstin: '', gst_default_rate: '0', order_types: [], table_count: '', upi_id: '', paper_width: '80mm',
};

const inputClass = (bad: boolean) =>
  `w-full px-3.5 py-2.5 bg-gray-50 border rounded-xl text-sm font-semibold text-[#111827] focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
    bad ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-gray-300 focus:border-[#2563EB] focus:ring-blue-100'
  }`;
const labelClass = 'block text-xs font-bold text-gray-800 mb-1.5';

export default function OnboardingPage() {
  const router = useRouter();
  const { userProfile, logoutUser } = useAppState();
  const [form, setForm] = useState<Form>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<SetupField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<SetupErrors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const prefilled = useRef(false);

  useEffect(() => {
    setEditing(new URLSearchParams(window.location.search).get('edit') === '1');
  }, []);

  // Fill from what is already saved, so an owner only adds what is missing.
  useEffect(() => {
    if (prefilled.current || !userProfile) return;
    prefilled.current = true;
    const p = userProfile as unknown as Record<string, unknown>;
    const s = (k: string) => (typeof p[k] === 'string' ? (p[k] as string) : '');
    setForm({
      owner_name: s('owner_name') === 'Owner' ? '' : s('owner_name'),
      email: s('email') || auth.currentUser?.email || '',
      phone: s('phone'),
      restaurant_name: s('restaurant_name'),
      business_type: s('business_type'),
      address: s('address'),
      state: s('state'),
      fssai_no: s('fssai_no'),
      gstin: s('gstin'),
      gst_default_rate: p.gst_default_rate != null ? String(p.gst_default_rate) : '0',
      order_types: Array.isArray(p.order_types) ? (p.order_types as string[]) : [],
      table_count: p.table_count != null ? String(p.table_count) : '',
      upi_id: s('upi_id'),
      paper_width: s('default_paper_width') || '80mm',
    });
  }, [userProfile]);

  // Client-side check of the whole form. Errors show once a field has been left or the form submitted.
  const check = useMemo(() => {
    const raw: Record<string, unknown> = {
      ...form,
      gst_default_rate: form.gst_default_rate === '' ? 0 : Number(form.gst_default_rate),
      table_count: form.table_count === '' ? '' : Number(form.table_count),
    };
    return validateOutletSetup(raw).errors;
  }, [form]);

  const shown = (k: SetupField): string | undefined => {
    if (!submitted && !touched[k]) return undefined;
    return check[k] || serverErrors[k];
  };

  const setField = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setServerErrors((s) => ({ ...s, [k as SetupField]: undefined }));
  };
  const touch = (k: SetupField) => setTouched((t) => ({ ...t, [k]: true }));

  const toggleOrderType = (id: string) => {
    setForm((f) => ({ ...f, order_types: f.order_types.includes(id) ? f.order_types.filter((x) => x !== id) : [...f.order_types, id] }));
    touch('order_types');
  };

  const missing = REQUIRED_FIELDS.filter((k) => !!check[k]);
  const doneCount = REQUIRED_FIELDS.length - missing.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitted(true);
    if (missing.length > 0) {
      setError(`Please complete ${missing.length} field${missing.length === 1 ? '' : 's'} before continuing.`);
      const first = document.querySelector('[data-invalid="true"]') as HTMLElement | null;
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSaving(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        setError('Sign in again to continue.');
        setSaving(false);
        return;
      }
      const res = await fetch('/api/outlet/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({
          ...form,
          gst_default_rate: form.gst_default_rate === '' ? 0 : Number(form.gst_default_rate),
          table_count: Number(form.table_count),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (body?.fields) setServerErrors(body.fields as SetupErrors);
        setError(body?.error || 'Could not save your details. Check your connection and try again.');
        setSaving(false);
        return;
      }
      router.push(editing ? '/settings' : '/dashboard');
    } catch (err) {
      console.error('Onboarding save failed:', err);
      setError('Could not save your details. Check your connection and try again.');
      setSaving(false);
    }
  };

  const Err = ({ k }: { k: SetupField }) => {
    const msg = shown(k);
    if (!msg) return null;
    return (
      <p className="mt-1.5 text-xs font-bold text-red-700" role="alert">
        {msg}
      </p>
    );
  };
  const bad = (k: SetupField) => !!shown(k);
  const invalidAttr = (k: SetupField) => (bad(k) ? 'true' : undefined);

  return (
    <div className="min-h-screen bg-gray-50/60 font-sans text-[#111827] flex flex-col items-center py-10 px-4 sm:px-6">
      <div className="w-full max-w-2xl space-y-3 text-center">
        <div className="inline-flex items-center space-x-2">
          <BrandMark size={44} />
          <span className="font-black text-xl text-[#111827]">Vyapar Deepam</span>
        </div>
        <h1 className="text-2xl font-black text-[#111827]">{editing ? 'Edit your outlet details' : 'Set up your outlet'}</h1>
        <p className="mx-auto max-w-xl text-sm font-semibold text-gray-700">
          These details appear on every bill, KOT and your public ordering page. The FSSAI number, UPI ID and paper width are needed to print correct bills.
        </p>
        <div className="mx-auto max-w-md">
          <div className="flex items-center justify-between text-xs font-bold text-gray-700">
            <span>{doneCount} of {REQUIRED_FIELDS.length} required details done</span>
            <span>{Math.round((doneCount / REQUIRED_FIELDS.length) * 100)}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-200">
            <div className="h-full rounded-full bg-[#2563EB] transition-all" style={{ width: `${(doneCount / REQUIRED_FIELDS.length) * 100}%` }} />
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-7 w-full max-w-2xl space-y-6 rounded-3xl border border-gray-200 bg-white px-6 py-7 shadow-xl sm:px-8">
        {error && <div className="rounded-2xl border-2 border-red-400 bg-red-50 p-3.5 text-sm font-bold text-red-800" role="alert">{error}</div>}

        <section className="space-y-4">
          <h2 className="border-b border-gray-100 pb-2 text-sm font-black text-[#111827]">1. Owner</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="owner_name">Your name *</label>
              <input id="owner_name" data-invalid={invalidAttr('owner_name')} className={inputClass(bad('owner_name'))} value={form.owner_name} onChange={(e) => setField('owner_name', e.target.value)} onBlur={() => touch('owner_name')} placeholder="e.g. Ravi Kumar" autoComplete="name" />
              <Err k="owner_name" />
            </div>
            <div>
              <label className={labelClass} htmlFor="phone">Mobile number *</label>
              <input id="phone" data-invalid={invalidAttr('phone')} inputMode="numeric" className={inputClass(bad('phone'))} value={form.phone} onChange={(e) => setField('phone', e.target.value.replace(/[^\d+ ]/g, '').slice(0, 16))} onBlur={() => touch('phone')} placeholder="10-digit mobile number" autoComplete="tel" />
              <Err k="phone" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="email">Email address *</label>
              <input id="email" type="email" data-invalid={invalidAttr('email')} className={inputClass(bad('email'))} value={form.email} onChange={(e) => setField('email', e.target.value)} onBlur={() => touch('email')} placeholder="name@example.com" autoComplete="email" />
              <Err k="email" />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="border-b border-gray-100 pb-2 text-sm font-black text-[#111827]">2. Business</h2>
          <div>
            <label className={labelClass} htmlFor="restaurant_name">Restaurant or shop name *</label>
            <input id="restaurant_name" data-invalid={invalidAttr('restaurant_name')} className={inputClass(bad('restaurant_name'))} value={form.restaurant_name} onChange={(e) => setField('restaurant_name', e.target.value)} onBlur={() => touch('restaurant_name')} placeholder="e.g. Sathveek Biryani House" />
            <Err k="restaurant_name" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="business_type">Business type *</label>
              <select id="business_type" data-invalid={invalidAttr('business_type')} className={inputClass(bad('business_type'))} value={form.business_type} onChange={(e) => setField('business_type', e.target.value)} onBlur={() => touch('business_type')}>
                <option value="">Choose…</option>
                {BUSINESS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <Err k="business_type" />
            </div>
            <div>
              <label className={labelClass} htmlFor="state">State *</label>
              <select id="state" data-invalid={invalidAttr('state')} className={inputClass(bad('state'))} value={form.state} onChange={(e) => setField('state', e.target.value)} onBlur={() => touch('state')}>
                <option value="">Choose…</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <Err k="state" />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="address">Full address with PIN code *</label>
            <textarea id="address" rows={2} data-invalid={invalidAttr('address')} className={inputClass(bad('address'))} value={form.address} onChange={(e) => setField('address', e.target.value)} onBlur={() => touch('address')} placeholder="Shop number, street, area, city, state, 6-digit PIN code" />
            <Err k="address" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="fssai_no">FSSAI licence number *</label>
              <input id="fssai_no" inputMode="numeric" data-invalid={invalidAttr('fssai_no')} className={inputClass(bad('fssai_no'))} value={form.fssai_no} onChange={(e) => setField('fssai_no', e.target.value.replace(/\D/g, '').slice(0, 14))} onBlur={() => touch('fssai_no')} placeholder="14 digits" />
              <Err k="fssai_no" />
            </div>
            <div>
              <label className={labelClass} htmlFor="gstin">GSTIN (optional)</label>
              <input id="gstin" data-invalid={invalidAttr('gstin')} className={inputClass(bad('gstin'))} value={form.gstin} onChange={(e) => setField('gstin', e.target.value.toUpperCase().slice(0, 15))} onBlur={() => touch('gstin')} placeholder="15 characters, or leave blank" />
              <Err k="gstin" />
            </div>
          </div>
          <div className="max-w-xs">
            <label className={labelClass} htmlFor="gst_default_rate">Default GST rate (%)</label>
            <input id="gst_default_rate" type="number" min={0} max={50} step="0.5" data-invalid={invalidAttr('gst_default_rate')} className={inputClass(bad('gst_default_rate'))} value={form.gst_default_rate} onChange={(e) => setField('gst_default_rate', e.target.value)} onBlur={() => touch('gst_default_rate')} />
            <Err k="gst_default_rate" />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="border-b border-gray-100 pb-2 text-sm font-black text-[#111827]">3. Orders and tables</h2>
          <fieldset data-invalid={invalidAttr('order_types')}>
            <legend className={labelClass}>How do you take orders? *</legend>
            <div className="flex flex-wrap gap-2">
              {ORDER_TYPES.map((o) => {
                const on = form.order_types.includes(o.id);
                return (
                  <label key={o.id} className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold ${on ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8]' : 'border-gray-300 bg-white text-gray-800'}`}>
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => toggleOrderType(o.id)} />
                    {on ? '✓ ' : ''}{o.label}
                  </label>
                );
              })}
            </div>
            <Err k="order_types" />
          </fieldset>
          <div className="max-w-xs">
            <label className={labelClass} htmlFor="table_count">Number of tables *</label>
            <input id="table_count" type="number" min={0} max={999} inputMode="numeric" data-invalid={invalidAttr('table_count')} className={inputClass(bad('table_count'))} value={form.table_count} onChange={(e) => setField('table_count', e.target.value)} onBlur={() => touch('table_count')} placeholder="0 if you have none" />
            <p className="mt-1 text-xs text-gray-700">Enter 0 for takeaway or delivery only. You can change tables later on the floor plan.</p>
            <Err k="table_count" />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="border-b border-gray-100 pb-2 text-sm font-black text-[#111827]">4. Payments and printing</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="upi_id">UPI ID *</label>
              <input id="upi_id" data-invalid={invalidAttr('upi_id')} className={inputClass(bad('upi_id'))} value={form.upi_id} onChange={(e) => setField('upi_id', e.target.value.trim())} onBlur={() => touch('upi_id')} placeholder="shop@okaxis" autoComplete="off" />
              <Err k="upi_id" />
              <p className="mt-1 text-xs text-gray-700">Printed as a QR code on every bill so customers can pay you directly.</p>
            </div>
            <div>
              <label className={labelClass} htmlFor="paper_width">Printer paper width *</label>
              <select id="paper_width" data-invalid={invalidAttr('paper_width')} className={inputClass(bad('paper_width'))} value={form.paper_width} onChange={(e) => setField('paper_width', e.target.value)} onBlur={() => touch('paper_width')}>
                {PAPER_WIDTHS.map((w) => <option key={w} value={w}>{w}{w === '80mm' ? ' (most common)' : ''}</option>)}
              </select>
              <Err k="paper_width" />
              <p className="mt-1 text-xs text-gray-700">Check the roll on your printer. This is the default for this device.</p>
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <CheckCircle2 className="h-4 w-4" />}
          <span>{saving ? 'Saving your outlet…' : editing ? 'Save changes' : 'Save and open my workspace'}</span>
        </button>

        {!submitted && missing.length > 0 && (
          <p className="text-center text-xs font-semibold text-gray-700">Still to do: {missing.map((k) => FIELD_LABEL[k]).join(', ')}.</p>
        )}

        <div className="flex items-center justify-between border-t border-gray-100 pt-4 text-xs text-gray-700">
          <span>Signed in as {form.email || userProfile?.email}</span>
          <button type="button" onClick={() => logoutUser()} className="inline-flex cursor-pointer items-center gap-1 font-bold text-gray-800 hover:text-[#111827]">
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </form>
    </div>
  );
}
