import React from 'react';
import { PageShell } from '@/components/site/PageShell';
import { Eyebrow, BrandMark } from '@/components/site/Site';
import { SITE } from '@/components/site/siteConfig';
import { MessageCircle, Phone } from 'lucide-react';

export const metadata = {
  title: 'About — Bill Nexa',
  description: 'Glowvai builds practical software for food businesses with Bill Nexa.',
};

const VALUES = [
  { t: 'Practical over fancy', d: 'Every screen is built for someone standing at a counter with a queue in front of them.', bg: 'bg-nx-blue-tint' },
  { t: 'No IT team needed', d: 'An owner should be able to set up, print and run the business without calling a developer.', bg: 'bg-nx-gold-tint' },
  { t: 'Honest pricing', d: 'Start free. Pay for the outlet you run, not for features you never use.', bg: 'bg-nx-mint-tint' },
  { t: 'Close to the customer', d: 'Support on WhatsApp and phone, from a team that knows food businesses.', bg: 'bg-nx-coral-tint' },
];

export default function AboutPage() {
  return (
    <PageShell>
      <section className="nx-gridbg relative overflow-hidden border-b-[1.5px] border-nx-ink pb-20 pt-[140px] lg:pb-28">
        <div className="mx-auto grid max-w-[1280px] items-center gap-14 px-5 lg:grid-cols-[1.2fr_0.8fr] lg:px-10">
          <div className="nx-rise min-w-0">
            <Eyebrow>About {SITE.name}</Eyebrow>
            <h1 className="mt-6 text-[clamp(42px,6.4vw,92px)] font-extrabold leading-[0.95]">
              Growth for food businesses, <span className="nx-mark">built in.</span>
            </h1>
            <p className="mt-7 max-w-[560px] text-[18px] leading-[1.6] text-nx-ink/75">
              {SITE.company} helps food outlets run better. {SITE.name} is the software side of that work: the counter, the kitchen and the money, in one system.
            </p>
          </div>
          <div className="nx-pop relative mx-auto w-full max-w-[360px]" style={{ animationDelay: '180ms' }}>
            <div className="absolute inset-0 translate-x-4 translate-y-4 rotate-3 rounded-[28px] border-[1.5px] border-nx-ink bg-nx-gold" aria-hidden="true" />
            <div className="nx-card relative grid aspect-square place-items-center !rounded-[28px] nx-dots bg-white">
              <BrandMark size={170} />
            </div>
          </div>
        </div>
      </section>

      <section className="nx-blue-bg nx-gridbg-dark border-b-[1.5px] border-nx-ink py-20 lg:py-28">
        <div className="mx-auto max-w-[1100px] px-5 lg:px-10">
          <Eyebrow>Our promise</Eyebrow>
          <h2 className="mt-6 text-[clamp(40px,7vw,104px)] font-extrabold leading-[0.93]">
            <span className="text-nx-gold">Your growth,</span> our responsibility.
          </h2>
          <p className="mt-8 max-w-[760px] text-[clamp(18px,2vw,24px)] leading-[1.5] text-white/90">{SITE.budgetLine} We keep the tools simple and the prices fair, so a small outlet and a growing chain can both afford to run properly.</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 py-20 lg:px-10 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr]">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <Eyebrow>What we believe</Eyebrow>
            <h2 className="mt-4 text-[clamp(32px,4.4vw,60px)] font-extrabold leading-[1]">How we build <span className="nx-mark">{SITE.name}.</span></h2>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2">
            {VALUES.map((v, i) => (
              <li key={v.t} className={`nx-card relative min-w-0 overflow-hidden p-7 ${v.bg} ${i % 2 ? 'sm:translate-y-8' : ''}`}>
                <span className="font-head text-[72px] font-extrabold leading-none tracking-[-0.06em] text-nx-ink/15" aria-hidden="true">0{i + 1}</span>
                <h3 className="mt-2 text-[24px] font-extrabold leading-tight">{v.t}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-nx-ink/75">{v.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-5 pb-8 pt-10 lg:px-10">
        <div className="nx-dark mx-auto max-w-[1280px] rounded-[26px] border-[1.5px] border-nx-ink p-8 shadow-[8px_8px_0_#3347FF] md:p-14">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <h2 className="text-[clamp(36px,5vw,68px)] font-extrabold leading-[0.97]">Talk to <span className="text-nx-gold">a real person.</span></h2>
              <p className="mt-4 flex items-center gap-2 text-[17px] text-white/85"><Phone className="h-5 w-5 text-nx-gold" />Call {SITE.phoneDisplay} or message us on WhatsApp.</p>
            </div>
            <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="nx-btn nx-btn-gold"><MessageCircle className="h-5 w-5" />Message us on WhatsApp</a>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
