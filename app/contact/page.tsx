"use client";

import React, { useState } from 'react';
import { Phone, MessageCircle, ArrowRight } from 'lucide-react';
import { Eyebrow } from '@/components/site/Site';
import { PageShell } from '@/components/site/PageShell';
import { SITE } from '@/components/site/siteConfig';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [outlet, setOutlet] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  // No server stores enquiries yet, so the form opens WhatsApp with the details filled in.
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hi Bill Nexa, I am ${name || '-'} from ${outlet || '-'} (${phone || '-'}).\n\n${message || ''}`;
    window.open(`https://wa.me/919912799855?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const field = 'mt-1.5 w-full rounded-xl border-[1.5px] border-nx-ink bg-white px-4 py-3 text-[16px] text-nx-ink placeholder:text-nx-ink/45 focus:border-nx-blue focus:outline-none focus:ring-4 focus:ring-nx-blue/20';
  const label = 'text-[14px] font-bold text-nx-ink';

  return (
    <PageShell>
      <section className="nx-gridbg border-b-[1.5px] border-nx-ink pb-20 pt-[140px] lg:pb-28">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:px-10">
          <div className="nx-rise min-w-0">
            <Eyebrow>Contact</Eyebrow>
            <h1 className="mt-6 text-[clamp(48px,7vw,104px)] font-extrabold leading-[0.93]">Talk to a <span className="nx-mark">person.</span></h1>
            <p className="mt-7 max-w-[480px] text-[18px] leading-relaxed text-nx-ink/75">Questions about billing, printers, menus or plans? Message us on WhatsApp or call during business hours.</p>
            <div className="mt-10 grid gap-4 sm:max-w-[480px]">
              <a href={SITE.phoneTel} className="nx-card nx-card-hover flex items-center gap-4 p-5">
                <span className="grid h-12 w-12 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-blue text-white"><Phone className="h-6 w-6" /></span>
                <span className="font-head text-[clamp(22px,3vw,30px)] font-extrabold tracking-tight">{SITE.phoneDisplay}</span>
              </a>
              <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="nx-card nx-card-hover flex items-center gap-4 p-5">
                <span className="grid h-12 w-12 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-mint text-nx-ink"><MessageCircle className="h-6 w-6" /></span>
                <span className="font-head text-[clamp(22px,3vw,30px)] font-extrabold tracking-tight">WhatsApp us →</span>
              </a>
            </div>
            {SITE.fssai && <p className="mt-8 text-[13px] font-semibold text-nx-ink/65">FSSAI Reg No: {SITE.fssai}</p>}
          </div>

          <form onSubmit={handleSend} className="nx-card nx-rise space-y-5 p-6 shadow-[8px_8px_0_#3347FF] md:p-9" style={{ animationDelay: '140ms' }}>
            <div>
              <label htmlFor="c-name" className={label}>Your name</label>
              <input id="c-name" required value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Full name" />
            </div>
            <div>
              <label htmlFor="c-outlet" className={label}>Outlet</label>
              <input id="c-outlet" value={outlet} onChange={(e) => setOutlet(e.target.value)} className={field} placeholder="Restaurant or café name" />
            </div>
            <div>
              <label htmlFor="c-phone" className={label}>Mobile number</label>
              <input id="c-phone" required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} placeholder="10-digit number" />
            </div>
            <div>
              <label htmlFor="c-msg" className={label}>How can we help?</label>
              <textarea id="c-msg" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className={field} placeholder="Tell us what you need" />
            </div>
            <button type="submit" className="nx-btn nx-btn-primary w-full sm:w-auto">
              Send on WhatsApp <ArrowRight className="h-4 w-4" />
            </button>
            <p className="text-[13px] text-nx-ink/65">Opens WhatsApp with your message filled in. Nothing is stored on this website.</p>
          </form>
        </div>
      </section>
    </PageShell>
  );
}
