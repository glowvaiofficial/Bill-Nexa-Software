'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandMark, Wordmark } from '@/components/site/Site';
import { CheckCircle2, LogOut } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { missingOutletDetails } from '@/lib/outletProfile';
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
  `w-full rounded-xl border-[1.5px] bg-white px-3.5 py-3 text-[15px] font-semibold text-nx-ink outline-none transition-shadow ${
    bad ? 'border-nx-coral focus:shadow-[3px_3px_0_#FF5C5C]' : 'border-nx-ink focus:shadow-[3px_3px_0_#3347FF]'
  }`;
const labelClass = 'mb-1.5 block text-[13.5px] font-bold text-nx-ink';

const STEPS = ['Owner', 'Business', 'Orders and tables', 'Payments and printing'];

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
  // Set once the server has saved the details. We then wait for the saved profile to reach this browser
  // before leaving, so the workspace never opens while the app still thinks setup is unfinished.
  const [savedGoTo, setSavedGoTo] = useState<string | null>(null);

  useEffect(() => {
    if (!savedGoTo) return;
    const go = () => router.replace(savedGoTo);
    if (userProfile && missingOutletDetails(userProfile).length === 0) {
      go();
      return;
    }
    const t = setTimeout(go, 6000);
    return () => clearTimeout(t);
  }, [savedGoTo, userProfile, router]);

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
      // Keep the saving state on until the profile has arrived and the effect above navigates.
      setSavedGoTo(editing ? '/settings' : '/dashboard');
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
    <div className="nx-site nx-gridbg min-h-screen">
      <div className="mx-auto grid max-w-[1180px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[340px_1fr] lg:gap-12 lg:py-12">
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <div className="flex items-center gap-3">
            <BrandMark size={42} />
            <Wordmark />
          </div>
          <h1 className="mt-8 text-[clamp(30px,3.6vw,44px)] font-extrabold leading-[1.02]">{editing ? 'Edit your outlet details' : 'Set up your outlet'}</h1>
          <p className="mt-4 text-[15.5px] leading-relaxed text-nx-ink/75">
            These details appear on every bill, KOT and your public ordering page. The FSSAI number, UPI ID and paper width are needed to print correct bills.
          </p>
          <div className="nx-card mt-7 p-5">
            <div className="flex items-center justify-between text-[13px] font-bold">
              <span>{doneCount} of {REQUIRED_FIELDS.length} required details done</span>
              <span className="rounded-md bg-nx-gold px-2 py-0.5">{Math.round((doneCount / REQUIRED_FIELDS.length) * 100)}%</span>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-md border-[1.5px] border-nx-ink bg-nx-canvas">
              <div className="h-full bg-nx-blue transition-all" style={{ width: `${(doneCount / REQUIRED_FIELDS.length) * 100}%` }} />
            </div>
            <ol className="mt-5 hidden space-y-2.5 lg:block">
              {STEPS.map((t, i) => (
                <li key={t} className="flex items-center gap-3 text-[14.5px] font-semibold">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-nx-ink text-[13px] font-bold text-nx-gold">{i + 1}</span>{t}
                </li>
              ))}
            </ol>
          </div>
        </aside>

      <form onSubmit={handleSubmit} noValidate className="nx-card w-full space-y-8 px-5 py-7 sm:px-8 sm:py-9">
        {error && <div className="rounded-xl border-[1.5px] border-nx-ink bg-nx-coral-tint p-3.5 text-sm font-bold text-nx-ink" role="alert">{error}</div>}

        <section className="space-y-4">
          <h2 className="flex items-center gap-3 border-b-[1.5px] border-nx-ink pb-3 text-[19px] font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-nx-ink text-[14px] text-nx-gold">1</span>Owner</h2>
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
          <h2 className="flex items-center gap-3 border-b-[1.5px] border-nx-ink pb-3 text-[19px] font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-nx-ink text-[14px] text-nx-gold">2</span>Business</h2>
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
          <h2 className="flex items-center gap-3 border-b-[1.5px] border-nx-ink pb-3 text-[19px] font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-nx-ink text-[14px] text-nx-gold">3</span>Orders and tables</h2>
          <fieldset data-invalid={invalidAttr('order_types')}>
            <legend className={labelClass}>How do you take orders? *</legend>
            <div className="flex flex-wrap gap-2">
              {ORDER_TYPES.map((o) => {
                const on = form.order_types.includes(o.id);
                return (
                  <label key={o.id} className={`flex cursor-pointer items-center gap-2 rounded-xl border-[1.5px] px-4 py-2.5 text-sm font-bold ${on ? 'border-nx-ink bg-nx-blue text-white' : 'border-nx-ink bg-white text-nx-ink hover:bg-nx-gold-tint'}`}>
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
            <p className="mt-1 text-[12.5px] text-nx-ink/65">Enter 0 for takeaway or delivery only. You can change tables later on the floor plan.</p>
            <Err k="table_count" />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="flex items-center gap-3 border-b-[1.5px] border-nx-ink pb-3 text-[19px] font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-nx-ink text-[14px] text-nx-gold">4</span>Payments and printing</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="upi_id">UPI ID *</label>
              <input id="upi_id" data-invalid={invalidAttr('upi_id')} className={inputClass(bad('upi_id'))} value={form.upi_id} onChange={(e) => setField('upi_id', e.target.value.trim())} onBlur={() => touch('upi_id')} placeholder="shop@okaxis" autoComplete="off" />
              <Err k="upi_id" />
              <p className="mt-1 text-[12.5px] text-nx-ink/65">Printed as a QR code on every bill so customers can pay you directly.</p>
            </div>
            <div>
              <label className={labelClass} htmlFor="paper_width">Printer paper width *</label>
              <select id="paper_width" data-invalid={invalidAttr('paper_width')} className={inputClass(bad('paper_width'))} value={form.paper_width} onChange={(e) => setField('paper_width', e.target.value)} onBlur={() => touch('paper_width')}>
                {PAPER_WIDTHS.map((w) => <option key={w} value={w}>{w}{w === '80mm' ? ' (most common)' : ''}</option>)}
              </select>
              <Err k="paper_width" />
              <p className="mt-1 text-[12.5px] text-nx-ink/65">Check the roll on your printer. This is the default for this device.</p>
            </div>
          </div>
        </section>

        <button type="submit" disabled={saving} className="nx-btn nx-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60">
          {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <CheckCircle2 className="h-4 w-4" />}
          <span>{saving ? 'Saving your outlet…' : editing ? 'Save changes' : 'Save and open my workspace'}</span>
        </button>

        {!submitted && missing.length > 0 && (
          <p className="text-center text-[13px] font-semibold text-nx-ink/75">Still to do: {missing.map((k) => FIELD_LABEL[k]).join(', ')}.</p>
        )}

        <div className="flex items-center justify-between border-t border-nx-line pt-4 text-[13px] text-nx-ink/70">
          <span>Signed in as {form.email || userProfile?.email}</span>
          <button type="button" onClick={() => logoutUser()} className="inline-flex cursor-pointer items-center gap-1 font-bold text-nx-ink hover:text-nx-blue">
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}
