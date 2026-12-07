import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FEATURES, FEATURE_BY_SLUG, FEATURE_GROUPS, INDUSTRIES } from '@/lib/marketing/catalog';
import { PageShell, PageHero, Band, SectionTitle, TopicCard, CheckList, ClosingCTA, FactRow, SplitSection, FAQList } from '@/components/site/PageShell';

export function generateStaticParams() {
  return FEATURES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const f = FEATURE_BY_SLUG[slug];
  if (!f) return {};
  return {
    title: `${f.name} for restaurants and shops | Vyapar Deepam`,
    description: f.intro,
    alternates: { canonical: `/features/${f.slug}` },
    openGraph: { title: `${f.name} | Vyapar Deepam`, description: f.short, ...(f.shot ? { images: [`/site/shots/${f.shot}.webp`] } : {}) },
  };
}

export default async function FeaturePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const feature = FEATURE_BY_SLUG[slug];
  if (!feature) notFound();
  const group = FEATURE_GROUPS.find((g) => g.id === feature.group);
  const usedBy = INDUSTRIES.filter((i) => i.features.includes(feature.slug));
  const sameGroup = FEATURES.filter((f) => f.group === feature.group && f.slug !== feature.slug);
  const related = [...sameGroup, ...FEATURES.filter((f) => f.group !== feature.group && f.slug !== feature.slug)].slice(0, 4);

  return (
    <PageShell>
      <PageHero
        eyebrow={`Feature · ${group?.name ?? 'Features'}`}
        title={<>{feature.name}. <em className="text-[#C8102E]">{feature.short.replace(/\.$/, '')}.</em></>}
        intro={feature.intro}
        artSlug={feature.slug}
        artLabel={feature.name}
        shot={feature.shot}
        secondary={{ href: '/demo', label: 'Book a demo' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Features', href: '/features' }, { label: feature.name }]}
      />

      <section className="mx-auto mt-20 max-w-[1320px] px-6 lg:px-12">
        <FactRow facts={feature.facts} />
      </section>

      <Band>
        <div className="grid items-start gap-12 lg:grid-cols-[1fr_1fr]">
          <SectionTitle kicker="What you get" title={`What ${feature.name.replace(/ \(.*\)$/, '').toLowerCase()} does.`} intro={group?.blurb} />
          <div className="rounded-3xl border border-[#17130F]/10 bg-[#FBF8F2] p-8">
            <CheckList items={feature.points} />
            {feature.appPath && (
              <p className="mt-8 border-t border-[#17130F]/10 pt-5 text-[14px] text-[#17130F]/60">
                In the app at <span className="font-mono text-[#17130F]">{feature.appPath}</span> after you sign in.
              </p>
            )}
          </div>
        </div>
      </Band>

      {feature.sections.length > 0 && (
        <section className="mx-auto max-w-[1320px] space-y-28 px-6 lg:px-12">
          {feature.sections.map((s, i) => (
            <SplitSection key={s.title} section={s} flip={i % 2 === 1} kicker={`${String(i + 1).padStart(2, '0')} · ${feature.name}`} />
          ))}
        </section>
      )}

      <Band tone="dark">
        <SectionTitle kicker="In this module" title={`Everything in ${feature.name.replace(/ \(.*\)$/, '').toLowerCase()}.`} />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {feature.modules.map((m) => (
            <div key={m.title} className="rounded-3xl border border-white/12 p-7">
              <p className="font-display text-[24px] leading-tight text-white">{m.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-white/65">{m.text}</p>
            </div>
          ))}
        </div>
      </Band>

      {usedBy.length > 0 && (
        <Band>
          <SectionTitle kicker="Who uses it" title="Businesses that rely on this most." />
          <div className="mt-10 flex flex-wrap gap-3">
            {usedBy.map((i) => (
              <Link key={i.slug} href={`/industries/${i.slug}`} className="rounded-full border border-[#17130F]/20 bg-white px-5 py-2.5 text-[15px] hover:border-[#C8102E] hover:text-[#C8102E]">{i.name}</Link>
            ))}
          </div>
        </Band>
      )}

      {feature.faqs.length > 0 && (
        <Band tone="paper">
          <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
            <SectionTitle kicker="Questions" title={`About ${feature.name.replace(/ \(.*\)$/, '').toLowerCase()}.`} />
            <FAQList items={feature.faqs} />
          </div>
        </Band>
      )}

      <Band>
        <SectionTitle kicker="More features" title="Works with the rest." />
        <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((f) => (
            <TopicCard key={f.slug} href={`/features/${f.slug}`} slug={f.slug} title={f.name} blurb={f.short} shot={f.shot} />
          ))}
        </div>
      </Band>

      <ClosingCTA title={`Start with ${feature.name.replace(/ \(.*\)$/, '').toLowerCase()} today.`} />
    </PageShell>
  );
}
