'use client';

import React, { useState } from 'react';
import { useAppState } from '@/lib/store';
import { db, doc, updateDoc } from '@/lib/firebase';
import { AlertSettings, alertSettingsFrom, whatsappLink } from '@/lib/alertSettings';

// Owner chooses which theft alerts to get and at what amounts. The server reads these when it raises an alert.
// Alerts are shown in Theft Control. WhatsApp is opened by the owner with one tap (no automatic sending).
export function AlertSettingsPanel() {
  const { userProfile, dataOwnerId } = useAppState();
  const stored = alertSettingsFrom(userProfile?.alert_settings);
  const [form, setForm] = useState<AlertSettings>(stored);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const ownerPhone = String(userProfile?.phone || '');
  const changed = JSON.stringify(form) !== JSON.stringify(stored);

  const set = <K extends keyof AlertSettings>(key: K, value: AlertSettings[K]) => setForm({ ...form, [key]: value });

  const save = async () => {
    if (!dataOwnerId) return;
    setSaving(true);
    setMessage('');
    try {
      await updateDoc(doc(db, 'users', dataOwnerId), { alert_settings: alertSettingsFrom(form) });
      setMessage('Saved.');
    } catch {
      setMessage('Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const testMessage = '🔔 *HFC Theft Control test*\nThis is a test alert. Your alert settings are working.';

  const check = (key: keyof AlertSettings, label: string) => (
    <label className="flex items-center gap-2 text-sm font-semibold text-gray-900">
      <input type="checkbox" checked={form[key] as boolean} onChange={(e) => set(key, e.target.checked as never)} />
      {label}
    </label>
  );
  const num = (key: keyof AlertSettings, label: string, suffix = '') => (
    <label className="flex items-center gap-2 text-sm font-semibold text-gray-900">
      <span className="min-w-[200px]">{label}</span>
      <input
        type="number"
        min={0}
        value={form[key] as number}
        onChange={(e) => set(key, Number(e.target.value) as never)}
        className="w-28 rounded-lg border border-gray-300 px-2 py-1 text-sm"
      />
      {suffix && <span className="text-gray-700">{suffix}</span>}
    </label>
  );

  const section = 'space-y-3 rounded-xl border border-gray-200 p-4';
  const title = 'text-xs font-black uppercase tracking-wide text-gray-700';

  return (
    <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5">
      <div>
        <h2 className="text-base font-bold">Alert settings</h2>
        <p className="text-xs text-gray-700">Choose which actions raise an alert. Alerts appear in Theft Control. Tap a WhatsApp button there to send one to your phone.</p>
      </div>

      <div className={section}>
        <p className={title}>Order alerts</p>
        {check('order_voided', 'Any order voided')}
        {check('multiple_voids', 'Several voids in one day')}
        {num('multiple_voids_threshold', 'Voids that count as several', 'or more')}
      </div>

      <div className={section}>
        <p className={title}>Discount alerts</p>
        {check('discount_alert', 'Any discount above a percentage')}
        {num('discount_alert_percent', 'Percentage', '%')}
        {check('daily_discount_alert', 'Total discounts in a day above an amount')}
        {num('daily_discount_threshold', 'Daily amount', '₹')}
      </div>

      <div className={section}>
        <p className={title}>Cash alerts</p>
        {check('cash_short_any', 'Cash short at shift close (any amount)')}
        {check('cash_short_critical', 'Critical alert when short by more than')}
        {num('cash_short_critical_amount', 'Critical short amount', '₹')}
        {check('cash_over', 'Cash over by more than')}
        {num('cash_over_amount', 'Over amount', '₹')}
      </div>

      <div className={section}>
        <p className={title}>Staff alerts</p>
        {check('failed_pin', 'Three wrong PINs (always on, for security)')}
      </div>

      <div className={section}>
        <p className={title}>WhatsApp numbers</p>
        <p className="text-sm font-semibold text-gray-900">Primary: {ownerPhone ? `+91 ${ownerPhone.replace(/\D/g, '').slice(-10)}` : 'not set (update your outlet profile)'}</p>
        <label className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <span className="min-w-[200px]">Secondary (optional)</span>
          <input
            value={form.secondary_phone}
            inputMode="tel"
            onChange={(e) => set('secondary_phone', e.target.value.replace(/\D/g, '').slice(-10) as never)}
            className="w-44 rounded-lg border border-gray-300 px-2 py-1 text-sm"
          />
        </label>
        <a
          href={whatsappLink(form.secondary_phone || ownerPhone, testMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
        >
          Send a test on WhatsApp
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving || !changed}
          className="rounded-xl bg-nx-blue px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving…' : 'Save alert settings'}
        </button>
        {message && <span className="text-sm font-semibold text-gray-800">{message}</span>}
      </div>
    </div>
  );
}
