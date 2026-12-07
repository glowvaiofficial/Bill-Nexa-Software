import type { Metadata } from 'next';
import { INDUSTRIES, INDUSTRY_GROUPS } from '@/lib/marketing/catalog';
import { PageShell, PageHero, Band, SectionTitle, TopicCard, ClosingCTA } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'Industries | Vyapar Deepam',
  description: 'Billing and POS for restaurants, fine dining, QSR, cafés, bars, cloud kitchens, tiffin centres, caterers, bakeries, sweet shops, ice cream parlours, juice bars, food trucks and kirana stores.',
  alternates: { canonical: '/industries' },
};

export default function IndustriesPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={`Industries · ${INDUSTRIES.length} kinds of outlet`}
        title={<>One system, <em className="text-[#C8102E]">every</em> kind of food outlet.</>}
        intro="From a table-service restaurant to a tiffin counter, a sweet shop or a kirana store. Pick your business and see how Vyapar Deepam fits it."
        artSlug="restaurant"
        artLabel="Restaurant billing"
        shot="floor"
        secondary={{ href: '/features', label: 'See the features' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Industries' }]}
      />
      {INDUSTRY_GROUPS.map((g, gi) => (
        <Band key={g.id} id={g.id} tone={gi % 2 ? 'paper' : 'plain'}>
          <SectionTitle kicker="Choose your business" title={g.name} />
          <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {INDUSTRIES.filter((i) => i.group === g.id).map((i) => (
              <TopicCard key={i.slug} href={`/industries/${i.slug}`} slug={i.slug} title={i.name} blurb={i.short} />
            ))}
          </div>
        </Band>
      ))}
      <ClosingCTA title="Not sure which fits you? Start free and see." />
    </PageShell>
  );
}
