import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { INDUSTRIES, INDUSTRY_BY_SLUG, FEATURE_BY_SLUG, INDUSTRY_GROUPS, SETUP_STEPS, PLAN } from '@/lib/marketing/catalog';
import { PageShell, PageHero, Band, SectionTitle, TopicCard, CheckList, ClosingCTA, FactRow, SplitSection, FAQList } from '@/components/site/PageShell';

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const i = INDUSTRY_BY_SLUG[slug];
  if (!i) return {};
  return {
    title: `${i.name} billing software and POS | Vyapar Deepam`,
    description: i.intro,
    alternates: { canonical: `/industries/${i.slug}` },
    openGraph: { title: `${i.name} billing and POS | Vyapar Deepam`, description: i.short, ...(i.shot ? { images: [`/site/shots/${i.shot}.webp`] } : {}) },
  };
}

export default async function IndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const industry = INDUSTRY_BY_SLUG[slug];
  if (!industry) notFound();
  const features = industry.features.map((f) => FEATURE_BY_SLUG[f]).filter(Boolean);
  const group = INDUSTRY_GROUPS.find((g) => g.id === industry.group);
  const others = [...INDUSTRIES.filter((i) => i.group === industry.group && i.slug !== industry.slug), ...INDUSTRIES.filter((i) => i.group !== industry.group)].slice(0, 3);
  const lower = industry.name.toLowerCase();

  return (
    <PageShell>
      <PageHero
        eyebrow={`Industry · ${group?.name ?? 'Industries'}`}
        title={<>{industry.name} billing, <em className="text-[#C8102E]">made simple</em>.</>}
        intro={industry.intro}
        artSlug={industry.slug}
        artLabel={`${industry.name} billing`}
        shot={industry.shot}
        secondary={{ href: '/pricing', label: 'See pricing' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Industries', href: '/industries' }, { label: industry.name }]}
      />

      <section className="mx-auto mt-20 max-w-[1320px] px-6 lg:px-12">
        <FactRow facts={[
          { value: `${PLAN.trialDays} days`, label: 'free to try, no card needed' },
          { value: `₹${PLAN.monthly}`, label: `a month, or ₹${PLAN.yearly.toLocaleString('en-IN')} for a year` },
          { value: `${features.length}`, label: `features a ${lower} uses most, all included` },
        ]} />
      </section>

      <Band>
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <SectionTitle kicker="What gets in the way" title="The problems we hear most." />
            <ul className="mt-8 space-y-4">
              {industry.pains.map((p) => (
                <li key={p} className="rounded-2xl border border-[#17130F]/10 bg-[#FBF8F2] px-6 py-5 text-[17px] leading-snug">{p}</li>
              ))}
            </ul>
          </div>
          <div>
            <SectionTitle kicker="How it helps" title="What changes on day one." />
            <div className="mt-8 rounded-3xl bg-[#17130F] p-8 text-white">
              <CheckList items={industry.solutions} tone="light" />
            </div>
          </div>
        </div>
      </Band>

      {industry.highlights.length > 0 && (
        <section className="mx-auto mt-24 max-w-[1320px] space-y-28 px-6 lg:px-12">
          {industry.highlights.map((s, i) => (
            <SplitSection key={s.title} section={s} flip={i % 2 === 1} kicker={`For a ${lower}`} />
          ))}
        </section>
      )}

      <Band tone="paper">
        <SectionTitle kicker="Features for you" title={`The parts a ${lower} uses most.`} intro="Every plan includes every feature. These are the ones that matter most for you." />
        <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <TopicCard key={f.slug} href={`/features/${f.slug}`} slug={f.slug} title={f.name} blurb={f.short} shot={f.shot} />
          ))}
        </div>
      </Band>

      <Band>
        <SectionTitle kicker="Set up in a day" title="From sign-in to first bill." />
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SETUP_STEPS.map((s, idx) => (
            <li key={s.title} className="rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-6">
              <span className="font-mono text-[12px] text-[#C8102E]">0{idx + 1}</span>
              <p className="mt-3 font-display text-[22px] leading-tight">{s.title}</p>
              <p className="mt-2 text-[15px] text-[#17130F]/65">{s.text}</p>
            </li>
          ))}
        </ol>
      </Band>

      {industry.faqs.length > 0 && (
        <Band tone="paper">
          <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
            <SectionTitle kicker="Questions" title={`For a ${lower}.`} />
            <FAQList items={industry.faqs} />
          </div>
        </Band>
      )}

      <Band>
        <SectionTitle kicker="Other businesses" title="See how it fits others." />
        <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-3">
          {others.map((i) => (
            <TopicCard key={i.slug} href={`/industries/${i.slug}`} slug={i.slug} title={i.name} blurb={i.short} />
          ))}
        </div>
      </Band>

      <ClosingCTA title={`Run your ${lower} on one system.`} />
    </PageShell>
  );
}
