import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { FEATURES, FEATURE_GROUPS } from '@/lib/marketing/catalog';
import { PageShell, PageHero, ClosingCTA } from '@/components/site/PageShell';
import { Shot } from '@/components/site/Shot';
import { IconTile, MiniLink } from '@/components/site/CatalogBlocks';

export const metadata: Metadata = {
  title: 'Features | Bill Nexa',
  description: 'Counter billing, GST bills, kitchen tickets and display, table QR and online ordering, Zomato and Swiggy entry, menu from a photo, stock, purchases, cash, khata, reports, loyalty, campaigns and Theft Control.',
  alternates: { canonical: '/features' },
};

export default function FeaturesPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={`Features · ${FEATURES.length} in every plan`}
        title={<>Everything the counter, the <span className="nx-mark">kitchen</span> and the office need.</>}
        intro="Billing, kitchen, tables, stock, money, customers and staff control, in one place. Every plan includes every feature; there is nothing extra to unlock."
        artSlug="counter-billing"
        artLabel="Counter billing"
        shot="dashboard"
        secondary={{ href: '/pricing', label: 'See pricing' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Features' }]}
      />

      {/* sticky jump bar */}
      <nav aria-label="Feature groups" className="sticky top-[105px] z-30 border-b-[1.5px] border-nx-ink bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] gap-2.5 overflow-x-auto px-5 py-3 lg:px-10 [scrollbar-width:none]">
          {FEATURE_GROUPS.map((g, i) => (
            <a key={g.id} href={`#${g.id}`} className="nx-chip shrink-0 transition-colors hover:bg-nx-gold focus-visible:bg-nx-gold">
              <span className="grid h-5 min-w-5 place-items-center rounded-md bg-nx-ink px-1 text-[11px] font-extrabold text-nx-gold">{i + 1}</span>
              {g.name}
            </a>
          ))}
        </div>
      </nav>

      {FEATURE_GROUPS.map((g, gi) => {
        const list = FEATURES.filter((f) => f.group === g.id);
        const [lead, ...rest] = list;
        const dark = gi % 3 === 1;
        return (
          <section
            key={g.id}
            id={g.id}
            className={`scroll-mt-[170px] border-b-[1.5px] border-nx-ink py-16 lg:py-24 ${dark ? 'nx-dark' : gi % 3 === 2 ? 'bg-white' : 'bg-nx-canvas'}`}
          >
            <div className="mx-auto grid max-w-[1280px] gap-10 px-5 lg:grid-cols-[320px_1fr] lg:gap-16 lg:px-10">
              <div className="lg:sticky lg:top-[190px] lg:self-start">
                <p className={`font-head text-[clamp(80px,10vw,132px)] font-extrabold leading-[0.8] tracking-[-0.06em] ${dark ? 'text-nx-gold' : 'text-nx-blue'}`} aria-hidden="true">{String(gi + 1).padStart(2, '0')}</p>
                <h2 className="mt-5 text-[clamp(28px,3vw,40px)] font-extrabold leading-[1.02]">{g.name}</h2>
                <p className={`mt-3 text-[17px] leading-snug ${dark ? 'text-white/80' : 'text-nx-ink/75'}`}>{g.blurb}</p>
                <p className={`mt-5 inline-block rounded-lg border-[1.5px] px-3 py-1 text-[13px] font-bold ${dark ? 'border-white/60 text-white' : 'border-nx-ink bg-white text-nx-ink'}`}>{list.length} features</p>
              </div>

              <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                {lead && (
                  <Link href={`/features/${lead.slug}`} className="nx-card nx-card-hover group grid gap-5 !bg-white p-5 text-nx-ink sm:col-span-2 md:grid-cols-[1fr_1.1fr] md:items-center">
                    <div className="min-w-0">
                      <IconTile slug={lead.slug} size={52} />
                      <h3 className="mt-4 text-[26px] font-extrabold leading-[1.05]">{lead.name}</h3>
                      <p className="mt-2 text-[15.5px] leading-snug text-nx-ink/70">{lead.short}</p>
                      <span className="mt-5 inline-flex items-center gap-2 text-[14.5px] font-bold underline decoration-nx-gold decoration-[3px] underline-offset-[6px]">
                        See how it works <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                      </span>
                    </div>
                    {lead.shot && <div className="min-w-0 overflow-hidden rounded-xl"><Shot name={lead.shot} crop className="!shadow-none" sizes="(min-width: 1024px) 28vw, 100vw" /></div>}
                  </Link>
                )}
                {rest.map((f) => (
                  <div key={f.slug} className="text-nx-ink">
                    <MiniLink href={`/features/${f.slug}`} slug={f.slug} title={f.name} blurb={f.short} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })}
      <ClosingCTA title="Try every part on your own menu." />
    </PageShell>
  );
}
