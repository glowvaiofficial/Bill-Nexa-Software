import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { INDUSTRIES, INDUSTRY_GROUPS } from '@/lib/marketing/catalog';
import { PageShell, PageHero, ClosingCTA } from '@/components/site/PageShell';
import { iconFor, toneFor } from '@/components/site/Art';

export const metadata: Metadata = {
  title: 'Industries | Bill Nexa',
  description: 'Billing and POS for restaurants, fine dining, QSR, cafés, bars, cloud kitchens, tiffin centres, caterers, bakeries, sweet shops, ice cream parlours, juice bars, food trucks and kirana stores.',
  alternates: { canonical: '/industries' },
};

export default function IndustriesPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={`Industries · ${INDUSTRIES.length} kinds of outlet`}
        title={<>One system, <span className="nx-mark">every</span> kind of food outlet.</>}
        intro="From a table-service restaurant to a tiffin counter, a sweet shop or a kirana store. Pick your business and see how Bill Nexa fits it."
        artSlug="restaurant"
        artLabel="Restaurant billing"
        shot="floor"
        secondary={{ href: '/features', label: 'See the features' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Industries' }]}
      />

      <nav aria-label="Industry groups" className="sticky top-[105px] z-30 border-b-[1.5px] border-nx-ink bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] items-center gap-2.5 overflow-x-auto px-5 py-3 lg:px-10 [scrollbar-width:none]">
          <span className="nx-kicker mr-2 shrink-0">Choose your business</span>
          {INDUSTRY_GROUPS.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="nx-chip shrink-0 transition-colors hover:bg-nx-gold focus-visible:bg-nx-gold">
              {g.name}
              <span className="rounded-md bg-nx-ink px-1.5 py-0.5 text-[11px] font-extrabold text-nx-gold">{INDUSTRIES.filter((i) => i.group === g.id).length}</span>
            </a>
          ))}
        </div>
      </nav>

      {INDUSTRY_GROUPS.map((g, gi) => {
        const list = INDUSTRIES.filter((i) => i.group === g.id);
        return (
          <section key={g.id} id={g.id} className={`scroll-mt-[170px] border-b-[1.5px] border-nx-ink py-16 lg:py-20 ${gi % 2 ? 'bg-white' : 'bg-nx-canvas'}`}>
            <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b-[1.5px] border-nx-ink pb-5">
                <div className="flex items-end gap-5">
                  <span className="font-head text-[clamp(56px,7vw,96px)] font-extrabold leading-[0.8] tracking-[-0.06em] text-nx-blue" aria-hidden="true">{String(gi + 1).padStart(2, '0')}</span>
                  <h2 className="text-[clamp(28px,3.4vw,46px)] font-extrabold leading-[1]">{g.name}</h2>
                </div>
                <p className="text-[14px] font-bold text-nx-ink/70">{list.length === 1 ? '1 kind of outlet' : `${list.length} kinds of outlet`}</p>
              </div>
              <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((i, idx) => {
                  const Icon = iconFor(i.slug);
                  const t = toneFor(i.slug);
                  return (
                    <li key={i.slug} className={idx === 0 && list.length === 1 ? 'sm:col-span-2 lg:col-span-3' : idx === 0 && list.length % 3 === 1 ? 'lg:col-span-2' : ''}>
                      <Link
                        href={`/industries/${i.slug}`}
                        className="nx-card nx-card-hover group relative flex h-full min-h-[210px] flex-col justify-between gap-8 overflow-hidden p-6 text-nx-ink"
                        style={{ background: t.bg }}
                      >
                        <span className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full opacity-80" style={{ background: t.soft }} aria-hidden="true" />
                        <span className="relative grid h-14 w-14 place-items-center rounded-2xl border-[1.5px] border-nx-ink bg-white shadow-[3px_3px_0_#0B1026]" style={{ color: t.fg }} aria-hidden="true">
                          <Icon className="h-7 w-7" />
                        </span>
                        <span className="relative flex items-end justify-between gap-4">
                          <span>
                            <span className="block font-head text-[26px] font-extrabold leading-[1.05] tracking-[-0.035em]">{i.name}</span>
                            <span className="mt-2 block max-w-[440px] text-[15px] leading-snug text-nx-ink/75">{i.short}</span>
                          </span>
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-nx-gold transition-transform group-hover:rotate-45"><ArrowUpRight className="h-4 w-4" aria-hidden="true" /></span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        );
      })}
      <ClosingCTA title="Not sure which fits you? Start free and see." />
    </PageShell>
  );
}
