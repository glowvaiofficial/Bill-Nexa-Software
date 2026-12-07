import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clock } from 'lucide-react';
import { PageShell, Band, Breadcrumbs, JsonLd, ClosingCTA } from '@/components/site/PageShell';
import { Shot } from '@/components/site/Shot';
import { GUIDES, GUIDE_BY_SLUG } from '@/lib/marketing/guides';
import { FEATURE_BY_SLUG } from '@/lib/marketing/catalog';

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = GUIDE_BY_SLUG[slug];
  if (!g) return {};
  return { title: `${g.title} | Help | Vyapar Deepam`, description: g.intro, alternates: { canonical: `/help/${g.slug}` } };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = GUIDE_BY_SLUG[slug];
  if (!guide) notFound();
  const feature = guide.feature ? FEATURE_BY_SLUG[guide.feature] : undefined;
  const more = GUIDES.filter((g) => g.slug !== guide.slug && g.category === guide.category)
    .concat(GUIDES.filter((g) => g.category !== guide.category))
    .slice(0, 3);

  return (
    <PageShell>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'HowTo', name: guide.title, description: guide.intro, totalTime: `PT${guide.minutes}M`,
        step: guide.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.title, text: s.text })),
      }} />
      <article className="pt-[124px]">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Help centre', href: '/help' }, { label: guide.title }]} />
          <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr]">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C8102E]">{guide.category}</p>
              <h1 className="mt-4 font-display text-[clamp(40px,5vw,72px)] leading-[0.98] tracking-tight">{guide.title}</h1>
              <p className="mt-6 text-[18px] leading-[1.6] text-[#17130F]/75">{guide.intro}</p>
              <p className="mt-4 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#17130F]/50"><Clock className="h-3.5 w-3.5" />About {guide.minutes} minutes</p>

              <ol className="mt-12 space-y-8">
                {guide.steps.map((s, i) => (
                  <li key={s.title} className="flex gap-5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#C8102E] font-mono text-[14px] text-white">{i + 1}</span>
                    <div>
                      <h2 className="font-display text-[26px] leading-tight">{s.title}</h2>
                      <p className="mt-2 text-[17px] leading-[1.65] text-[#17130F]/75">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>

              {guide.tips && guide.tips.length > 0 && (
                <div className="mt-12 rounded-3xl border border-amber-300 bg-amber-50 p-7">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-900">Good to know</p>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[16px] text-amber-950">
                    {guide.tips.map((t) => <li key={t}>{t}</li>)}
                  </ul>
                </div>
              )}
              {feature && (
                <p className="mt-10 text-[15px] text-[#17130F]/70">More about this feature: <Link href={`/features/${feature.slug}`} className="text-[#C8102E] underline underline-offset-4">{feature.name}</Link></p>
              )}
            </div>
            {guide.shot && <div className="min-w-0 lg:sticky lg:top-28 lg:self-start"><Shot name={guide.shot} /></div>}
          </div>
        </div>
      </article>

      <Band tone="paper">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] opacity-60">More guides</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {more.map((g) => (
            <Link key={g.slug} href={`/help/${g.slug}`} className="rounded-3xl border border-[#17130F]/10 bg-white p-6 hover:border-[#C8102E]">
              <p className="font-display text-[22px] leading-tight">{g.title}</p>
              <p className="mt-2 text-[14px] text-[#17130F]/60">{g.intro}</p>
            </Link>
          ))}
        </div>
      </Band>
      <ClosingCTA title="Try it on your own outlet." />
    </PageShell>
  );
}
