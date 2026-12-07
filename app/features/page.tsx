import type { Metadata } from 'next';
import Link from 'next/link';
import { FEATURES, FEATURE_GROUPS } from '@/lib/marketing/catalog';
import { PageShell, PageHero, Band, SectionTitle, TopicCard, ClosingCTA } from '@/components/site/PageShell';

export const metadata: Metadata = {
  title: 'Features | Vyapar Deepam',
  description: 'Counter billing, GST bills, kitchen tickets and display, table QR and online ordering, Zomato and Swiggy entry, menu from a photo, stock, purchases, cash, khata, reports, loyalty, campaigns and Theft Control.',
  alternates: { canonical: '/features' },
};

export default function FeaturesPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow={`Features · ${FEATURES.length} in every plan`}
        title={<>Everything the counter, the <em className="text-[#C8102E]">kitchen</em> and the office need.</>}
        intro="Billing, kitchen, tables, stock, money, customers and staff control, in one place. Every plan includes every feature; there is nothing extra to unlock."
        artSlug="counter-billing"
        artLabel="Counter billing"
        shot="dashboard"
        secondary={{ href: '/pricing', label: 'See pricing' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Features' }]}
      />
      <nav aria-label="Feature groups" className="mx-auto mt-16 flex max-w-[1320px] flex-wrap gap-3 px-6 lg:px-12">
        {FEATURE_GROUPS.map((g) => (
          <Link key={g.id} href={`#${g.id}`} className="rounded-full border border-[#17130F]/20 bg-white px-5 py-2.5 text-[14px] hover:border-[#C8102E] hover:text-[#C8102E]">{g.name}</Link>
        ))}
      </nav>
      {FEATURE_GROUPS.map((g, gi) => (
        <Band key={g.id} id={g.id} tone={gi % 2 ? 'paper' : 'plain'}>
          <SectionTitle kicker={`${String(gi + 1).padStart(2, '0')} · ${g.name}`} title={g.blurb} />
          <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.filter((f) => f.group === g.id).map((f) => (
              <TopicCard key={f.slug} href={`/features/${f.slug}`} slug={f.slug} title={f.name} blurb={f.short} shot={f.shot} />
            ))}
          </div>
        </Band>
      ))}
      <ClosingCTA title="Try every part on your own menu." />
    </PageShell>
  );
}
