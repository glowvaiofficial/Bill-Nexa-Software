import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FEATURES, FEATURE_BY_SLUG, FEATURE_GROUPS, INDUSTRIES } from '@/lib/marketing/catalog';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { PageShell, PageHero, Band, SectionTitle, ClosingCTA, FAQList } from '@/components/site/PageShell';
import { IconTile, NumBadge, SectionRow, MiniLink } from '@/components/site/CatalogBlocks';

export function generateStaticParams() {
  return FEATURES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const f = FEATURE_BY_SLUG[slug];
  if (!f) return {};
  return {
    title: `${f.name} for restaurants and shops | Bill Nexa`,
    description: f.intro,
    alternates: { canonical: `/features/${f.slug}` },
    openGraph: { title: `${f.name} | Bill Nexa`, description: f.short, ...(f.shot ? { images: [`/site/shots/${f.shot}.webp`] } : {}) },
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

  const short = feature.name.replace(/ \(.*\)$/, '').toLowerCase();
  const factTones = ['bg-nx-blue-tint', 'bg-nx-gold-tint', 'bg-nx-mint-tint'];

  return (
    <PageShell>
      <PageHero
        eyebrow={`Feature · ${group?.name ?? 'Features'}`}
        title={<>{feature.name}. <span className="nx-mark">{feature.short.replace(/\.$/, '')}.</span></>}
        intro={feature.intro}
        artSlug={feature.slug}
        artLabel={feature.name}
        shot={feature.shot}
        secondary={{ href: '/demo', label: 'Book a demo' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Features', href: '/features' }, { label: feature.name }]}
      />

      {/* fact tiles pulled up over the hero edge */}
      <section aria-label="Key facts" className="relative z-10 mx-auto -mt-10 max-w-[1280px] px-5 lg:px-10">
        <div className="grid gap-4 md:grid-cols-3">
          {feature.facts.map((f, i) => (
            <div key={f.label} className={`nx-card flex items-center gap-5 p-5 ${factTones[i % 3]}`}>
              <NumBadge n={i + 1} tone={i === 0 ? 'blue' : i === 1 ? 'gold' : 'ink'} />
              <div className="min-w-0">
                <p className="font-head text-[clamp(26px,2.6vw,36px)] font-extrabold leading-none tracking-[-0.04em]">{f.value}</p>
                <p className="mt-1.5 text-[14.5px] leading-snug text-nx-ink/75">{f.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Band>
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="lg:sticky lg:top-[140px]">
            <SectionTitle kicker="What you get" title={`What ${short} does.`} intro={group?.blurb} />
            {feature.appPath && (
              <p className="mt-7 flex items-start gap-3 rounded-xl border-[1.5px] border-nx-ink bg-nx-ink px-4 py-3 text-[14.5px] text-white">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-nx-gold" aria-hidden="true" />
                <span>In the app at <strong className="text-nx-gold">{feature.appPath}</strong> after you sign in.</span>
              </p>
            )}
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {feature.points.map((p, i) => (
              <li key={p} className={`nx-card flex gap-4 p-5 !shadow-[4px_4px_0_#0B1026] ${i === 0 && feature.points.length % 2 === 1 ? 'sm:col-span-2' : ''}`}>
                <NumBadge n={i + 1} tone={i % 3 === 0 ? 'blue' : i % 3 === 1 ? 'gold' : 'ink'} />
                <span className="text-[16px] leading-snug text-nx-ink/90">{p}</span>
              </li>
            ))}
          </ol>
        </div>
      </Band>

      {feature.sections.length > 0 && (
        <section className="mt-24 space-y-20 border-y-[1.5px] border-nx-ink bg-white py-16 lg:space-y-28 lg:py-24">
          {feature.sections.map((s, i) => (
            <div key={s.title} className="mx-auto max-w-[1280px] px-5 lg:px-10">
              <SectionRow section={s} n={i + 1} flip={i % 2 === 1} tag={feature.name} />
            </div>
          ))}
        </section>
      )}

      <Band tone="dark">
        <SectionTitle kicker="In this module" title={`Everything in ${short}.`} />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {feature.modules.map((m, i) => {
            const big = i === 0 && feature.modules.length > 3;
            const tint = ['bg-nx-blue', 'bg-nx-gold text-nx-ink', 'bg-nx-mint text-nx-ink'];
            return (
              <div key={m.title} className={`rounded-[18px] border-[1.5px] p-6 ${big ? `${tint[0]} border-white/70 sm:col-span-2 lg:col-span-4 lg:p-8` : 'border-white/25 bg-white/[0.06] lg:col-span-2'}`}>
                <div className="flex items-center gap-3">
                  <span className={`grid h-7 min-w-7 place-items-center rounded-md px-1 text-[12px] font-extrabold ${big ? 'bg-nx-gold text-nx-ink' : 'bg-nx-gold text-nx-ink'}`}>{i + 1}</span>
                  <h3 className={`font-head font-bold leading-tight tracking-[-0.02em] ${big ? 'text-[28px]' : 'text-[21px]'}`}>{m.title}</h3>
                </div>
                <p className={`mt-3 leading-relaxed text-white/80 ${big ? 'max-w-[560px] text-[16.5px]' : 'text-[15px]'}`}>{m.text}</p>
              </div>
            );
          })}
        </div>
      </Band>

      {usedBy.length > 0 && (
        <Band>
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
            <SectionTitle kicker="Who uses it" title="Businesses that rely on this most." />
            <ul className="grid gap-3 sm:grid-cols-2">
              {usedBy.map((i) => (
                <li key={i.slug}>
                  <Link href={`/industries/${i.slug}`} className="nx-card nx-card-hover group flex items-center gap-4 p-4 !shadow-[4px_4px_0_#0B1026]">
                    <IconTile slug={i.slug} size={40} />
                    <span className="flex-1 font-head text-[17px] font-bold tracking-[-0.02em]">{i.name}</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Band>
      )}

      {feature.faqs.length > 0 && (
        <Band tone="paper">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
            <div className="lg:sticky lg:top-[140px] lg:self-start"><SectionTitle kicker="Questions" title={`About ${short}.`} /></div>
            <FAQList items={feature.faqs} />
          </div>
        </Band>
      )}

      <Band>
        <SectionTitle kicker="More features" title="Works with the rest." />
        <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 pt-1 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {related.map((f) => (
            <div key={f.slug} className="w-[290px] shrink-0 snap-start lg:w-auto">
              <MiniLink href={`/features/${f.slug}`} slug={f.slug} title={f.name} blurb={f.short} />
            </div>
          ))}
        </div>
      </Band>

      <ClosingCTA title={`Start with ${short} today.`} />
    </PageShell>
  );
}
