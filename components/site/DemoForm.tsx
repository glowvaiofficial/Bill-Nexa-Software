'use client';

import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';

// The demo request is written into a WhatsApp message to our team; nothing is stored on the website.
export function DemoForm({ businesses, interests, whatsappNumber }: { businesses: string[]; interests: string[]; whatsappNumber: string }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [outlet, setOutlet] = useState('');
  const [business, setBusiness] = useState(businesses[0] || '');
  const [city, setCity] = useState('');
  const [when, setWhen] = useState('Any time');
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState('');

  const toggle = (i: string) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (!name.trim()) return setError('Please enter your name.');
    if (!/^[6-9]\d{9}$/.test(digits)) return setError('Please enter a 10-digit mobile number.');
    setError('');
    const lines = [
      'Hi Bill Nexa, I would like a demo.',
      `Name: ${name.trim()}`,
      `Mobile: ${digits}`,
      outlet.trim() && `Outlet: ${outlet.trim()}`,
      `Business: ${business}`,
      city.trim() && `City: ${city.trim()}`,
      picked.length > 0 && `Interested in: ${picked.join(', ')}`,
      `Best time to call: ${when}`,
    ].filter(Boolean);
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
  };

  const field = 'mt-2 w-full rounded-xl border-[1.5px] border-nx-ink bg-white px-4 py-3 text-[16px] text-nx-ink outline-none transition-shadow focus:shadow-[3px_3px_0_#3347FF]';
  const label = 'block text-[14px] font-bold text-nx-ink';

  return (
    <form onSubmit={submit} className="nx-card space-y-5 p-6 sm:p-8" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={label}>Your name<input value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" required /></label>
        <label className={label}>Mobile number<input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} inputMode="numeric" autoComplete="tel" placeholder="10 digits" required /></label>
        <label className={label}>Outlet name<input value={outlet} onChange={(e) => setOutlet(e.target.value)} className={field} /></label>
        <label className={label}>City<input value={city} onChange={(e) => setCity(e.target.value)} className={field} autoComplete="address-level2" /></label>
        <label className={label}>Type of business
          <select value={business} onChange={(e) => setBusiness(e.target.value)} className={field}>
            {businesses.map((b) => <option key={b}>{b}</option>)}
            <option>Something else</option>
          </select>
        </label>
        <label className={label}>Best time to call
          <select value={when} onChange={(e) => setWhen(e.target.value)} className={field}>
            {['Any time', 'Morning', 'Afternoon', 'Evening'].map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <fieldset>
        <legend className={label}>What would you like to see?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {interests.map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={picked.includes(i)}
              onClick={() => toggle(i)}
              className={`rounded-full border-[1.5px] border-nx-ink px-4 py-2 text-[14px] font-semibold transition-colors ${picked.includes(i) ? 'bg-nx-blue text-white' : 'bg-white hover:bg-nx-gold-tint'}`}
            >
              {i}
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="rounded-xl border-[1.5px] border-nx-ink bg-nx-coral-tint px-4 py-3 text-[14px] font-semibold text-nx-ink">{error}</p>}
      <button type="submit" className="nx-btn nx-btn-primary w-full">
        <MessageCircle className="h-5 w-5" /> Send on WhatsApp
      </button>
      <p className="text-[13px] leading-relaxed text-nx-ink/60">This opens WhatsApp with your details written in a message to our team. Nothing is sent until you press send, and nothing is stored on this website.</p>
    </form>
  );
}
