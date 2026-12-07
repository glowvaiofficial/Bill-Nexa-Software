"use client";

import React, { useState } from 'react';
import { SiteHeader, SiteFooter, Eyebrow, FloatingWhatsApp } from '@/components/site/Site';
import { SITE, siteStyles } from '@/components/site/siteConfig';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [outlet, setOutlet] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  // No server stores enquiries yet, so the form opens WhatsApp with the details filled in.
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hi Vyapar Deepam, I am ${name || '-'} from ${outlet || '-'} (${phone || '-'}).\n\n${message || ''}`;
    window.open(`https://wa.me/919912799855?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const field = 'w-full border-0 border-b border-[#17130F]/30 bg-transparent py-3 text-[17px] text-[#17130F] placeholder:text-[#17130F]/35 focus:border-[#C8102E] focus:outline-none';

  return (
    <main className="min-h-screen bg-[#F3EEE4] text-[#17130F] font-sans antialiased">
      <style dangerouslySetInnerHTML={{ __html: siteStyles }} />
      <SiteHeader />

      <section className="mx-auto grid max-w-[1320px] gap-16 px-6 pt-40 pb-32 lg:grid-cols-2 lg:px-12">
        <div className="space-y-10">
          <Eyebrow>Contact</Eyebrow>
          <h1 className="font-display text-[clamp(52px,7vw,104px)] leading-[0.92] tracking-tight">Talk to a <em className="text-[#C8102E]">person.</em></h1>
          <p className="max-w-md text-[18px] leading-relaxed text-[#17130F]/70">Questions about billing, printers, menus or plans? Message us on WhatsApp or call during business hours.</p>
          <div className="space-y-6 border-t border-[#17130F]/15 pt-8">
            <a href={SITE.phoneTel} className="block font-display text-[32px] hover:text-[#C8102E]">{SITE.phoneDisplay}</a>
            <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="block font-display text-[32px] hover:text-[#C8102E]">WhatsApp us →</a>
          </div>
          {SITE.fssai && <p className="font-mono text-[12px] text-[#17130F]/50">FSSAI Reg No: {SITE.fssai}</p>}
        </div>

        <form onSubmit={handleSend} className="space-y-8 self-center">
          <div>
            <label className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#17130F]/55">Your name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Full name" />
          </div>
          <div>
            <label className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#17130F]/55">Outlet</label>
            <input value={outlet} onChange={(e) => setOutlet(e.target.value)} className={field} placeholder="Restaurant or café name" />
          </div>
          <div>
            <label className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#17130F]/55">Mobile number</label>
            <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} placeholder="10-digit number" />
          </div>
          <div>
            <label className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#17130F]/55">How can we help?</label>
            <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className={field} placeholder="Tell us what you need" />
          </div>
          <button type="submit" className="inline-flex items-center gap-3 rounded-full bg-[#C8102E] px-8 py-4 text-[15px] font-medium text-white hover:bg-[#A50D24] transition-colors">
            Send on WhatsApp →
          </button>
          <p className="text-[12px] text-[#17130F]/50">Opens WhatsApp with your message filled in. Nothing is stored on this website.</p>
        </form>
      </section>

      <SiteFooter />
      <FloatingWhatsApp />
    </main>
  );
}
