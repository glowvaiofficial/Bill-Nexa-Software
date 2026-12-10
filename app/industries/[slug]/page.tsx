import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { INDUSTRIES, INDUSTRY_BY_SLUG, FEATURE_BY_SLUG, INDUSTRY_GROUPS, SETUP_STEPS, PLAN } from '@/lib/marketing/catalog';
import Link from 'next/link';
import { ArrowUpRight, Check, X as XIcon } from 'lucide-react';
import { PageShell, PageHero, Band, SectionTitle, TopicCard, ClosingCTA, FAQList } from '@/components/site/PageShell';
import { Shot } from '@/components/site/Shot';
import { IconTile, NumBadge, SectionRow, MiniLink } from '@/components/site/CatalogBlocks';

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const i = INDUSTRY_BY_SLUG[slug];
  if (!i) return {};
  return {
    title: `${i.name} billing software and POS | Bill Nexa`,
    description: i.intro,
    alternates: { canonical: `/industries/${i.slug}` },
    openGraph: { title: `${i.name} billing and POS | Bill Nexa`, description: i.short, ...(i.shot ? { images: [`/site/shots/${i.shot}.webp`] } : {}) },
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

  const [leadF, ...restF] = features;
  const stats = [
    { value: `${PLAN.trialDays} days`, label: 'free to try, no card needed' },
    { value: `₹${PLAN.monthly}`, label: `a month, or ₹${PLAN.yearly.toLocaleString('en-IN')} for a year` },
    { value: `${features.length}`, label: `features a ${lower} uses most, all included` },
  ];

  return (
    <PageShell>
      <PageHero
        eyebrow={`Industry · ${group?.name ?? 'Industries'}`}
        title={<>{industry.name} billing, <span className="nx-mark">made simple</span>.</>}
        intro={industry.intro}
        artSlug={industry.slug}
        artLabel={`${industry.name} billing`}
        shot={industry.shot}
        secondary={{ href: '/pricing', label: 'See pricing' }}
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Industries', href: '/industries' }, { label: industry.name }]}
      />

      {/* one ruled strip of facts */}
      <section aria-label="Key facts" className="relative z-10 mx-auto -mt-10 max-w-[1280px] px-5 lg:px-10">
        <dl className="nx-card grid divide-y-[1.5px] divide-nx-ink overflow-hidden md:grid-cols-3 md:divide-x-[1.5px] md:divide-y-0">
          {stats.map((f, i) => (
            <div key={f.label} className={`px-7 py-6 ${i === 0 ? 'bg-nx-gold-tint' : i === 1 ? 'bg-white' : 'bg-nx-blue-tint'}`}>
              <dt className="sr-only">{f.label}</dt>
              <dd className="font-head text-[clamp(30px,3.4vw,46px)] font-extrabold leading-none tracking-[-0.04em]">{f.value}</dd>
              <p className="mt-2 text-[15px] leading-snug text-nx-ink/75" aria-hidden="true">{f.label}</p>
            </div>
          ))}
        </dl>
      </section>

      {/* pains and solutions side by side */}
      <Band>
        <SectionTitle kicker="Before and after" title={`What gets in the way of a ${lower}, and what changes on day one.`} />
        <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-[1fr_auto_1fr] lg:gap-0">
          <div className="rounded-[18px] border-[1.5px] border-nx-ink bg-nx-coral-tint p-6 lg:rounded-r-none lg:border-r-0 lg:p-8">
            <h3 className="text-[22px] font-extrabold">The problems we hear most.</h3>
            <ul className="mt-6 space-y-3">
              {industry.pains.map((p) => (
                <li key={p} className="flex gap-3 rounded-xl border-[1.5px] border-nx-ink bg-white px-4 py-3.5 text-[16.5px] leading-snug">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-nx-ink text-white"><XIcon className="h-3 w-3" strokeWidth={3} /></span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="hidden items-center lg:flex" aria-hidden="true">
            <span className="z-10 -mx-5 grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-nx-ink bg-nx-gold shadow-[3px_3px_0_#0B1026]"><ArrowUpRight className="h-5 w-5 rotate-45" /></span>
          </div>
          <div className="nx-dark rounded-[18px] border-[1.5px] border-nx-ink p-6 lg:rounded-l-none lg:p-8">
            <h3 className="text-[22px] font-extrabold text-nx-gold">How it helps.</h3>
            <ul className="mt-6 space-y-3">
              {industry.solutions.map((p) => (
                <li key={p} className="flex gap-3 rounded-xl border-[1.5px] border-white/25 bg-white/[0.06] px-4 py-3.5 text-[16.5px] leading-snug text-white/95">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-nx-mint text-nx-ink"><Check className="h-3 w-3" strokeWidth={3} /></span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Band>

      {industry.highlights.length > 0 && (
        <section className="mt-24 space-y-20 border-y-[1.5px] border-nx-ink bg-white py-16 lg:space-y-28 lg:py-24">
          {industry.highlights.map((s, i) => (
            <div key={s.title} className="mx-auto max-w-[1280px] px-5 lg:px-10">
              <SectionRow section={s} n={i + 1} flip={i % 2 === 1} tag={`For a ${lower}`} />
            </div>
          ))}
        </section>
      )}

      {/* features: one lead tile, the rest ranked */}
      <Band>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-14">
          <div className="lg:sticky lg:top-[140px] lg:self-start">
            <SectionTitle kicker="Features for you" title={`The parts a ${lower} uses most.`} intro="Every plan includes every feature. These are the ones that matter most for you." />
          </div>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            {leadF && (
              <Link href={`/features/${leadF.slug}`} className="nx-card nx-card-hover group grid gap-5 bg-nx-blue-tint p-5 sm:col-span-2 md:grid-cols-[1fr_1.1fr] md:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-3"><IconTile slug={leadF.slug} size={48} /><NumBadge n={1} tone="gold" /></div>
                  <h3 className="mt-4 text-[26px] font-extrabold leading-[1.05]">{leadF.name}</h3>
                  <p className="mt-2 text-[15.5px] leading-snug text-nx-ink/75">{leadF.short}</p>
                </div>
                {leadF.shot && <div className="min-w-0 overflow-hidden rounded-xl"><Shot name={leadF.shot} crop className="!shadow-none" sizes="(min-width: 1024px) 30vw, 100vw" /></div>}
              </Link>
            )}
            {restF.map((f) => <MiniLink key={f.slug} href={`/features/${f.slug}`} slug={f.slug} title={f.name} blurb={f.short} />)}
          </div>
        </div>
      </Band>

      {/* setup timeline */}
      <section className="nx-blue-bg nx-gridbg-dark mt-24 border-y-[1.5px] border-nx-ink py-16 lg:py-20">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <p className="nx-kicker !text-white">Set up in a day</p>
          <h2 className="mt-4 max-w-[760px] text-[clamp(30px,3.8vw,52px)] font-extrabold leading-[1.02]">From sign-in to first bill.</h2>
          <ol className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SETUP_STEPS.map((s, idx) => (
              <li key={s.title} className="relative rounded-[18px] border-[1.5px] border-nx-ink bg-white p-6 text-nx-ink shadow-[5px_5px_0_#FFB81C]">
                <NumBadge n={idx + 1} tone="blue" />
                <h3 className="mt-4 text-[22px] font-extrabold leading-tight">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-snug text-nx-ink/75">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {industry.faqs.length > 0 && (
        <Band>
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
            <div className="lg:sticky lg:top-[140px] lg:self-start"><SectionTitle kicker="Questions" title={`For a ${lower}.`} /></div>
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
