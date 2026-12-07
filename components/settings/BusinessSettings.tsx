"use client";

import React, { useEffect, useState } from 'react';
import { ShoppingBag, Receipt, Bell, Save, CheckCircle2, Percent, Wallet } from 'lucide-react';
import { useAppState } from '@/lib/store';
import { db, doc, getDoc, setDoc } from '@/lib/firebase';

type Form = {
  invoicePrefix: string;
  loyaltyEarn: string;
  loyaltyValue: string;
  discountCap: string;
  serviceCharge: string;
  receiptFooter: string;
  showGstin: boolean;
  acceptingOnline: boolean;
  deliveryEnabled: boolean;
  minOrder: string;
  tableOrdering: boolean;
  expiryWarnDays: string;
  pendingAlertMinutes: string;
  upiId: string;
  ingredientEstimates: boolean;
};

const inputClass = 'w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-bold text-[#111827] focus:bg-white focus:border-[#2563EB] focus:outline-none';

const toNumber = (v: string, min: number, max: number): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50 p-3 cursor-pointer">
      <span>
        <span className="block text-xs font-bold text-gray-900">{label}</span>
        <span className="block text-[11px] text-gray-500">{hint}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-[#2563EB]" />
    </label>
  );
}

// Owner-controlled settings. Billing, receipt and loyalty values go to users/{uid}, which the
// POS and receipts already read from the profile. Online and table-QR switches go to
// public_outlets/{uid}, because the public ordering pages and API read them without sign-in.
export function BusinessSettings() {
  const { userProfile, dataOwnerId } = useAppState();
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!dataOwnerId || !userProfile) return;
    let cancelled = false;
    getDoc(doc(db, 'public_outlets', dataOwnerId))
      .then((snap) => {
        if (cancelled) return;
        const pub = (snap.exists() ? snap.data() : {}) as Record<string, any>;
        setForm({
          invoicePrefix: userProfile.invoice_prefix || 'INV',
          loyaltyEarn: String(userProfile.loyalty_earn_per_100 ?? 1),
          loyaltyValue: String(userProfile.loyalty_value_per_point ?? 1),
          discountCap: userProfile.max_discount_pct == null ? '' : String(userProfile.max_discount_pct),
          serviceCharge: String(userProfile.service_charge_pct ?? 0),
          receiptFooter: userProfile.receipt_footer || '',
          showGstin: userProfile.show_gstin_on_bill !== false,
          acceptingOnline: pub.accepting_online !== false,
          deliveryEnabled: pub.delivery_enabled !== false,
          minOrder: String(pub.min_order ?? 0),
          tableOrdering: pub.table_ordering_enabled !== false,
          expiryWarnDays: String(userProfile.expiry_warn_days ?? 7),
          pendingAlertMinutes: String(userProfile.pending_alert_minutes ?? 15),
          upiId: pub.upi_id || userProfile.upi_id || '',
          ingredientEstimates: userProfile.ingredient_estimates === true,
        });
      })
      .catch((err) => console.warn('Business settings load notice:', err));
    return () => {
      cancelled = true;
    };
  }, [dataOwnerId, userProfile?.uid]);

  if (!dataOwnerId || !userProfile) return null;
  if (!form) {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 text-xs text-gray-500">Loading business settings…</div>
    );
  }

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !dataOwnerId) return;
    const earn = toNumber(form.loyaltyEarn, 0, 100);
    const value = toNumber(form.loyaltyValue, 0, 100);
    const minOrder = toNumber(form.minOrder, 0, 100000);
    const expiry = toNumber(form.expiryWarnDays, 1, 90);
    const pending = toNumber(form.pendingAlertMinutes, 1, 240);
    const service = toNumber(form.serviceCharge, 0, 30);
    const cap = form.discountCap.trim() === '' ? null : toNumber(form.discountCap, 0, 100);
    if (earn === null || value === null || minOrder === null || expiry === null || pending === null || service === null || (form.discountCap.trim() !== '' && cap === null)) {
      setError('Check the numbers. Each one must be within its allowed range.');
      return;
    }
    const upi = form.upiId.trim();
    if (upi && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upi)) {
      setError('Enter a valid UPI ID, like yourname@bank.');
      return;
    }
    const prefix = form.invoicePrefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (!prefix) {
      setError('The invoice prefix needs at least one letter or number.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await Promise.all([
        setDoc(doc(db, 'users', dataOwnerId), {
          invoice_prefix: prefix,
          loyalty_earn_per_100: earn,
          loyalty_value_per_point: value,
          max_discount_pct: cap,
          service_charge_pct: service,
          receipt_footer: form.receiptFooter.trim().slice(0, 120),
          show_gstin_on_bill: form.showGstin,
          upi_id: upi,
          expiry_warn_days: expiry,
          pending_alert_minutes: pending,
          ingredient_estimates: form.ingredientEstimates,
        }, { merge: true }),
        setDoc(doc(db, 'public_outlets', dataOwnerId), {
          accepting_online: form.acceptingOnline,
          delivery_enabled: form.deliveryEnabled,
          min_order: minOrder,
          table_ordering_enabled: form.tableOrdering,
          upi_id: upi,
          receipt_footer: form.receiptFooter.trim().slice(0, 120),
          show_gstin_on_bill: form.showGstin,
        }, { merge: true }),
      ]);
      setForm({ ...form, invoicePrefix: prefix });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      console.error(err);
      setError('Could not save. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-xs space-y-6">
      <div className="border-b border-[#E5E7EB] pb-3">
        <h2 className="font-bold text-base text-[#111827]">Business Preferences</h2>
        <p className="text-xs text-gray-500">These settings change how billing, the bill, online ordering, table QR ordering and alerts behave for your outlet.</p>
      </div>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900"><Percent className="h-4 w-4 text-[#2563EB]" /> Billing controls</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Cashier discount limit (%)</label>
            <input className={inputClass} type="number" min={0} max={100} placeholder="No limit" value={form.discountCap} onChange={(e) => set('discountCap', e.target.value)} />
            <p className="mt-1 text-[11px] text-gray-500">Cashiers and waiters cannot discount more than this. Owners and managers are not limited. Leave blank for no limit.</p>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Service charge (%)</label>
            <input className={inputClass} type="number" min={0} max={30} step="0.5" value={form.serviceCharge} onChange={(e) => set('serviceCharge', e.target.value)} />
            <p className="mt-1 text-[11px] text-gray-500">Added to every dine-in and takeaway bill. Set 0 to turn it off.</p>
          </div>
        </div>
        <Toggle label="Show GSTIN on the bill" hint="Turn off if your GSTIN should not print on customer bills." checked={form.showGstin} onChange={(v) => set('showGstin', v)} />
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">Bill footer message</label>
          <input className={inputClass} maxLength={120} placeholder="e.g. Thank you! Visit again. Follow us @yourcafe" value={form.receiptFooter} onChange={(e) => set('receiptFooter', e.target.value)} />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900"><Wallet className="h-4 w-4 text-[#2563EB]" /> Payments</h3>
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">UPI ID for payment QR codes</label>
          <input className={inputClass} placeholder="yourname@bank" value={form.upiId} onChange={(e) => set('upiId', e.target.value)} />
          <p className="mt-1 text-[11px] text-gray-500">Bills and the table bill screen show a scan-to-pay code for this ID. Leave blank to show no payment code.</p>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900"><Receipt className="h-4 w-4 text-[#2563EB]" /> Loyalty & invoices</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Invoice prefix</label>
            <input className={inputClass} value={form.invoicePrefix} maxLength={8} onChange={(e) => set('invoicePrefix', e.target.value)} />
            <p className="mt-1 text-[11px] text-gray-500">Bills read like {form.invoicePrefix.trim().toUpperCase() || 'INV'}-00001.</p>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Points per ₹100 spent</label>
            <input className={inputClass} type="number" min={0} max={100} step="0.5" value={form.loyaltyEarn} onChange={(e) => set('loyaltyEarn', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Value of one point (₹)</label>
            <input className={inputClass} type="number" min={0} max={100} step="0.5" value={form.loyaltyValue} onChange={(e) => set('loyaltyValue', e.target.value)} />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900"><ShoppingBag className="h-4 w-4 text-[#2563EB]" /> Online ordering & table QR</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Toggle label="Accept online orders" hint="Turn off to pause your public ordering page." checked={form.acceptingOnline} onChange={(v) => set('acceptingOnline', v)} />
          <Toggle label="Offer delivery" hint="When off, customers can only choose pick up." checked={form.deliveryEnabled} onChange={(v) => set('deliveryEnabled', v)} />
          <Toggle label="Table QR ordering" hint="When off, guests who scan a table code cannot open a new table." checked={form.tableOrdering} onChange={(v) => set('tableOrdering', v)} />
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Minimum online order (₹)</label>
            <input className={inputClass} type="number" min={0} max={100000} value={form.minOrder} onChange={(e) => set('minOrder', e.target.value)} />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900"><ShoppingBag className="h-4 w-4 text-[#2563EB]" /> Inventory</h3>
        <Toggle
          label="Estimate ingredient use when dishes sell"
          hint="Off by default. When on, selling a dish with rice, biryani, chicken, fried, noodles, chilli or curry in its name lowers the matching raw material by a fixed amount (rice 0.2, chicken 0.25, oil 0.05, masala 0.02 per dish). It is a rough estimate made for one kitchen, not a recipe. Leave it off unless that suits your menu, and count your stock to correct any difference."
          checked={form.ingredientEstimates}
          onChange={(v) => set('ingredientEstimates', v)}
        />
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gray-900"><Bell className="h-4 w-4 text-[#2563EB]" /> Alert thresholds</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Warn about expiry this many days ahead</label>
            <input className={inputClass} type="number" min={1} max={90} value={form.expiryWarnDays} onChange={(e) => set('expiryWarnDays', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Mark an online order urgent after (minutes)</label>
            <input className={inputClass} type="number" min={1} max={240} value={form.pendingAlertMinutes} onChange={(e) => set('pendingAlertMinutes', e.target.value)} />
          </div>
        </div>
      </section>

      {error && <p className="text-xs font-bold text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-3">
        {saved && <span className="flex items-center gap-1 text-xs font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
        <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
          <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save business preferences'}
        </button>
      </div>
    </form>
  );
}
