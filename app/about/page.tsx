import React from 'react';
import { SiteHeader, SiteFooter, Eyebrow, BrandMark, FloatingWhatsApp } from '@/components/site/Site';
import { SITE, siteStyles } from '@/components/site/siteConfig';

export const metadata = {
  title: 'About — Vyapar Deepam',
  description: 'Vyapar Deepam Consultancy Services builds practical software for food businesses.',
};

const VALUES = [
  { t: 'Practical over fancy', d: 'Every screen is built for someone standing at a counter with a queue in front of them.' },
  { t: 'No IT team needed', d: 'An owner should be able to set up, print and run the business without calling a developer.' },
  { t: 'Honest pricing', d: 'Start free. Pay for the outlet you run, not for features you never use.' },
  { t: 'Close to the customer', d: 'Support on WhatsApp and phone, from a team that knows food businesses.' },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#F3EEE4] text-[#17130F] font-sans antialiased selection:bg-[#C8102E] selection:text-white">
      <style dangerouslySetInnerHTML={{ __html: siteStyles }} />
      <SiteHeader tone="dark" />

      <section className="relative bg-[#C8102E] text-white pt-40 pb-28 overflow-hidden">
        <div className="relative mx-auto max-w-[1320px] px-6 lg:px-12 grid lg:grid-cols-[1.1fr_0.9fr] gap-16 items-center">
          <div className="space-y-7">
            <p className="font-mono text-[11.5px] uppercase tracking-[0.2em] text-white/70">About {SITE.name}</p>
            <h1 className="font-display text-[clamp(44px,7vw,100px)] leading-[0.95] tracking-tight">
              Growth for food businesses, <em>built in.</em>
            </h1>
            <p className="text-lg text-white/80 leading-[1.6] max-w-xl">
              {SITE.company} helps food outlets run better. {SITE.name} is the software side of that work: the counter, the kitchen and the money, in one system.
            </p>
          </div>
          <div className="relative w-full max-w-[420px] mx-auto hfc-rise flex items-center justify-center" style={{ animationDelay: '180ms' }}>
            <div className="bg-white p-8 shadow-[0_40px_80px_-25px_rgba(0,0,0,0.35)] aspect-square w-full flex items-center justify-center">
              <BrandMark size={160} />
            </div>
          </div>
        </div>
      </section>

      <section className="py-32 bg-[#F3EEE4]">
        <div className="max-w-4xl mx-auto px-6 lg:px-12 text-center space-y-8">
          <Eyebrow>Our promise</Eyebrow>
          <h2 className="font-display text-[clamp(36px,6vw,80px)] leading-[0.98] tracking-tight">
            <span className="text-[#C8102E]">Your growth,</span> our responsibility.
          </h2>
          <p className="text-xl text-[#17130F]/65 leading-relaxed">{SITE.budgetLine} We keep the tools simple and the prices fair, so a small outlet and a growing chain can both afford to run properly.</p>
        </div>
      </section>

      <section className="py-28 bg-[#FBF8F2] border-t border-[#17130F]/15">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <div className="max-w-2xl space-y-5">
            <Eyebrow>What we believe</Eyebrow>
            <h2 className="font-display text-[clamp(36px,5vw,64px)] leading-[0.98] tracking-tight">How we build {SITE.name}.</h2>
          </div>
          <ul className="mt-14 border-t border-[#17130F]/15">
            {VALUES.map((v, i) => (
              <li key={v.t} className="flex gap-8 border-b border-[#17130F]/15 py-9">
                <span className="font-mono text-[13px] text-[#C8102E] shrink-0 pt-1">0{i + 1}</span>
                <div>
                  <h3 className="font-display text-[26px] leading-tight">{v.t}</h3>
                  <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#17130F]/65">{v.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-32 bg-[#C8102E] text-white text-center">
        <div className="max-w-3xl mx-auto px-6 space-y-8">
          <h2 className="font-display text-[clamp(40px,6vw,72px)] leading-[0.95] tracking-tight">Talk to a real person.</h2>
          <p className="text-lg text-white/85">Call {SITE.phoneDisplay} or message us on WhatsApp.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-3 rounded-full bg-white pl-7 pr-2 py-2 text-[15px] font-medium text-[#C8102E] hover:bg-white/90 transition-colors">
              Message us on WhatsApp
              <span className="grid place-items-center w-9 h-9 rounded-full bg-[#C8102E] text-white group-hover:rotate-45 transition-transform">→</span>
            </a>
          </div>
        </div>
      </section>

      <SiteFooter />
      <FloatingWhatsApp />
    </main>
  );
}
