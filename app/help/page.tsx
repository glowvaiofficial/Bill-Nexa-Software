import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, ArrowUpRight, Phone, MessageCircle, HelpCircle } from 'lucide-react';
import { PageShell, Breadcrumbs } from '@/components/site/PageShell';
import { Eyebrow } from '@/components/site/Site';
import { SITE } from '@/components/site/siteConfig';
import { GUIDES, GUIDE_CATEGORIES } from '@/lib/marketing/guides';
import { iconFor, toneFor } from '@/components/site/Art';

export const metadata: Metadata = {
  title: 'Help centre | Bill Nexa',
  description: 'Step-by-step guides for setting up your outlet, loading your menu, printing, billing, tables, the kitchen display, cash, khata, staff and Theft Control.',
  alternates: { canonical: '/help' },
};

const anchor = (c: string) => c.toLowerCase().replace(/[^a-z]+/g, '-');

export default function HelpPage() {
  const cats = GUIDE_CATEGORIES.filter((c) => GUIDES.some((g) => g.category === c));
  return (
    <PageShell>
      <section className="nx-dark nx-gridbg-dark relative border-b-[1.5px] border-nx-ink pb-16 pt-[136px]">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <div className="[&_nav]:text-white/70 [&_nav_a:hover]:text-nx-gold"><Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Help centre' }]} /></div>
          <div className="grid items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div className="nx-rise">
              <Eyebrow>Help centre</Eyebrow>
              <h1 className="mt-6 text-[clamp(46px,7vw,104px)] font-extrabold leading-[0.93]">How can we <span className="text-nx-gold">help</span>?</h1>
            </div>
            <p className="max-w-[520px] text-[18px] leading-[1.6] text-white/80">{GUIDES.length} step-by-step guides for every part of the app, a page of common questions, and a real person on the phone or WhatsApp when you need one.</p>
          </div>
          <nav aria-label="Guide categories" className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cats.map((c, i) => {
              const first = GUIDES.find((g) => g.category === c)!;
              const Icon = iconFor(first.feature || first.slug);
              const t = toneFor(c);
              return (
                <a key={c} href={`#${anchor(c)}`} className="nx-pop group flex items-center gap-3 rounded-xl border-[1.5px] border-white/80 bg-white p-3 text-nx-ink shadow-[4px_4px_0_#FFB81C] transition-transform hover:-translate-y-0.5" style={{ animationDelay: `${i * 60}ms` }}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border-[1.5px] border-nx-ink" style={{ background: t.bg, color: t.fg }}><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0">
                    <span className="block font-head text-[16px] font-bold leading-tight">{c}</span>
                    <span className="block text-[13px] text-nx-ink/70">{GUIDES.filter((g) => g.category === c).length} guides</span>
                  </span>
                </a>
              );
            })}
            <Link href="/faq" className="nx-pop flex items-center gap-3 rounded-xl border-[1.5px] border-white/80 bg-nx-gold p-3 font-head text-[16px] font-bold text-nx-ink shadow-[4px_4px_0_#3347FF] transition-transform hover:-translate-y-0.5"><span className="grid h-11 w-11 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-white"><HelpCircle className="h-5 w-5" /></span>FAQ</Link>
          </nav>
        </div>
      </section>

      <div className="mx-auto mt-16 max-w-[1280px] space-y-16 px-5 lg:px-10">
        {cats.map((c, ci) => {
          const list = GUIDES.filter((g) => g.category === c);
          return (
            <section key={c} id={anchor(c)} className="grid scroll-mt-32 gap-8 lg:grid-cols-[300px_1fr]">
              <div className="lg:sticky lg:top-32 lg:self-start">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-nx-ink font-head text-[20px] font-extrabold text-nx-gold">0{ci + 1}</span>
                <h2 className="mt-4 text-[clamp(30px,3.4vw,44px)] font-extrabold leading-[1.02]">{c}</h2>
                <p className="mt-2 text-[15px] text-nx-ink/70">{list.length} {list.length === 1 ? 'guide' : 'guides'}</p>
              </div>
              <div className="grid gap-4">
                {list.map((g) => {
                  const Icon = iconFor(g.feature || g.slug);
                  const t = toneFor(g.slug);
                  return (
                    <Link key={g.slug} href={`/help/${g.slug}`} className="nx-card nx-card-hover group grid items-center gap-4 p-5 sm:grid-cols-[auto_1fr_auto] sm:gap-6">
                      <span className="grid h-14 w-14 place-items-center rounded-xl border-[1.5px] border-nx-ink" style={{ background: t.bg, color: t.fg }}><Icon className="h-6 w-6" /></span>
                      <div className="min-w-0">
                        <h3 className="text-[22px] font-bold leading-tight group-hover:text-nx-blue">{g.title}</h3>
                        <p className="mt-1.5 text-[15px] leading-relaxed text-nx-ink/70">{g.intro}</p>
                        <p className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-nx-canvas px-2 py-1 text-[13px] font-semibold text-nx-ink/75"><Clock className="h-3.5 w-3.5" />{g.minutes} min · {g.steps.length} steps</p>
                      </div>
                      <span className="hidden h-9 w-9 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-nx-gold transition-transform group-hover:rotate-45 sm:grid"><ArrowUpRight className="h-4 w-4" /></span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <section className="nx-blue-bg nx-gridbg-dark mt-24 border-y-[1.5px] border-nx-ink py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-5 lg:grid-cols-[1fr_1.4fr] lg:px-10">
          <div>
            <Eyebrow>Still stuck?</Eyebrow>
            <h2 className="mt-4 text-[clamp(34px,4.4vw,60px)] font-extrabold leading-[0.98]">Talk to a <span className="text-nx-gold">real person</span>.</h2>
            <p className="mt-5 max-w-[460px] text-[17px] text-white/85">Call or message us. We help with setup, printers, menus and anything that is not working as it should.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { href: SITE.whatsapp, ext: true, Icon: MessageCircle, title: 'WhatsApp', text: 'The quickest way. Send a photo or screenshot of the problem.' },
              { href: SITE.phoneTel, ext: false, Icon: Phone, title: SITE.phoneDisplay, text: 'Call us for setup help.' },
              { href: '/faq', ext: false, Icon: HelpCircle, title: 'FAQ', text: 'Short answers to the questions we hear most.' },
            ].map((c) => {
              const inner = (<><span className="grid h-11 w-11 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-nx-gold"><c.Icon className="h-5 w-5" /></span><p className="mt-4 font-head text-[22px] font-extrabold leading-tight break-words">{c.title}</p><p className="mt-1.5 text-[14.5px] text-nx-ink/75">{c.text}</p></>);
              const cls = 'nx-card nx-card-hover block p-5 text-nx-ink !shadow-[5px_5px_0_#0B1026]';
              return c.ext
                ? <a key={c.title} href={c.href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
                : c.href.startsWith('/') ? <Link key={c.title} href={c.href} className={cls}>{inner}</Link> : <a key={c.title} href={c.href} className={cls}>{inner}</a>;
            })}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
