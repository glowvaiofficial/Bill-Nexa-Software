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
      'Hi Vyapar Deepam, I would like a demo.',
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

  const field = 'mt-2 w-full rounded-2xl border border-[#17130F]/15 bg-white px-4 py-3 text-[16px] text-[#17130F] outline-none focus:border-[#C8102E]';
  const label = 'block text-[14px] font-medium text-[#17130F]/80';

  return (
    <form onSubmit={submit} className="space-y-5 rounded-[28px] border border-[#17130F]/10 bg-[#FBF8F2] p-6 sm:p-8" noValidate>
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
              className={`rounded-full border px-4 py-2 text-[14px] transition-colors ${picked.includes(i) ? 'border-[#C8102E] bg-[#C8102E] text-white' : 'border-[#17130F]/20 bg-white hover:border-[#C8102E]'}`}
            >
              {i}
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-[14px] text-red-800">{error}</p>}
      <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C8102E] px-7 py-4 text-[15px] font-medium text-white hover:bg-[#A50D24]">
        <MessageCircle className="h-5 w-5" /> Send on WhatsApp
      </button>
      <p className="text-[13px] leading-relaxed text-[#17130F]/55">This opens WhatsApp with your details written in a message to our team. Nothing is sent until you press send, and nothing is stored on this website.</p>
    </form>
  );
}
