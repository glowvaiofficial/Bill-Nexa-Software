import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, ArrowUpRight, Phone, MessageCircle, HelpCircle } from 'lucide-react';
import { PageShell, Band, SectionTitle, Breadcrumbs } from '@/components/site/PageShell';
import { Eyebrow } from '@/components/site/Site';
import { SITE } from '@/components/site/siteConfig';
import { GUIDES, GUIDE_CATEGORIES } from '@/lib/marketing/guides';

export const metadata: Metadata = {
  title: 'Help centre | Vyapar Deepam',
  description: 'Step-by-step guides for setting up your outlet, loading your menu, printing, billing, tables, the kitchen display, cash, khata, staff and Theft Control.',
  alternates: { canonical: '/help' },
};

const anchor = (c: string) => c.toLowerCase().replace(/[^a-z]+/g, '-');

export default function HelpPage() {
  return (
    <PageShell>
      <section className="pt-[124px]">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Help centre' }]} />
          <Eyebrow>Help centre</Eyebrow>
          <h1 className="mt-8 max-w-[900px] font-display text-[clamp(44px,6vw,92px)] leading-[0.95] tracking-tight">How can we <em className="text-[#C8102E]">help</em>?</h1>
          <p className="mt-8 max-w-[620px] text-[18px] leading-[1.6] text-[#17130F]/75">{GUIDES.length} step-by-step guides for every part of the app, a page of common questions, and a real person on the phone or WhatsApp when you need one.</p>
          <nav aria-label="Guide categories" className="mt-10 flex flex-wrap gap-3">
            {GUIDE_CATEGORIES.map((c) => (
              <a key={c} href={`#${anchor(c)}`} className="rounded-full border border-[#17130F]/20 bg-white px-5 py-2.5 text-[14px] hover:border-[#C8102E] hover:text-[#C8102E]">{c}</a>
            ))}
            <Link href="/faq" className="rounded-full bg-[#17130F] px-5 py-2.5 text-[14px] text-white hover:bg-[#C8102E]">FAQ</Link>
          </nav>
        </div>
      </section>

      {GUIDE_CATEGORIES.map((c, i) => {
        const list = GUIDES.filter((g) => g.category === c);
        if (list.length === 0) return null;
        return (
          <Band key={c} id={anchor(c)} tone={i % 2 ? 'paper' : 'plain'}>
            <SectionTitle kicker="Guides" title={c} />
            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {list.map((g) => (
                <Link key={g.slug} href={`/help/${g.slug}`} className="group flex flex-col justify-between rounded-3xl border border-[#17130F]/10 bg-white p-7 hover:border-[#C8102E]">
                  <div>
                    <p className="font-display text-[26px] leading-tight group-hover:text-[#C8102E]">{g.title}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#17130F]/65">{g.intro}</p>
                  </div>
                  <p className="mt-6 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-[#17130F]/50">
                    <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{g.minutes} min · {g.steps.length} steps</span>
                    <ArrowUpRight className="h-4 w-4 text-[#C8102E]" />
                  </p>
                </Link>
              ))}
            </div>
          </Band>
        );
      })}

      <Band tone="dark">
        <SectionTitle kicker="Still stuck?" title="Talk to a real person." intro="Call or message us. We help with setup, printers, menus and anything that is not working as it should." />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-3xl border border-white/12 p-7 hover:bg-white/5"><MessageCircle className="h-6 w-6 text-[#E8553F]" /><p className="mt-4 font-display text-[26px] text-white">WhatsApp</p><p className="mt-1 text-[15px] text-white/65">The quickest way. Send a photo or screenshot of the problem.</p></a>
          <a href={SITE.phoneTel} className="rounded-3xl border border-white/12 p-7 hover:bg-white/5"><Phone className="h-6 w-6 text-[#E8553F]" /><p className="mt-4 font-display text-[26px] text-white">{SITE.phoneDisplay}</p><p className="mt-1 text-[15px] text-white/65">Call us for setup help.</p></a>
          <Link href="/faq" className="rounded-3xl border border-white/12 p-7 hover:bg-white/5"><HelpCircle className="h-6 w-6 text-[#E8553F]" /><p className="mt-4 font-display text-[26px] text-white">FAQ</p><p className="mt-1 text-[15px] text-white/65">Short answers to the questions we hear most.</p></Link>
        </div>
      </Band>
    </PageShell>
  );
}
