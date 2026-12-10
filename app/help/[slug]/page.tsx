import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Clock, Lightbulb, ArrowUpRight } from 'lucide-react';
import { PageShell, Band, Breadcrumbs, JsonLd, ClosingCTA } from '@/components/site/PageShell';
import { Shot } from '@/components/site/Shot';
import { iconFor, toneFor } from '@/components/site/Art';
import { GUIDES, GUIDE_BY_SLUG } from '@/lib/marketing/guides';
import { FEATURE_BY_SLUG } from '@/lib/marketing/catalog';

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = GUIDE_BY_SLUG[slug];
  if (!g) return {};
  return { title: `${g.title} | Help | Bill Nexa`, description: g.intro, alternates: { canonical: `/help/${g.slug}` } };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = GUIDE_BY_SLUG[slug];
  if (!guide) notFound();
  const feature = guide.feature ? FEATURE_BY_SLUG[guide.feature] : undefined;
  const more = GUIDES.filter((g) => g.slug !== guide.slug && g.category === guide.category)
    .concat(GUIDES.filter((g) => g.category !== guide.category))
    .slice(0, 3);
  const Icon = iconFor(guide.feature || guide.slug);
  const tone = toneFor(guide.slug);

  return (
    <PageShell>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'HowTo', name: guide.title, description: guide.intro, totalTime: `PT${guide.minutes}M`,
        step: guide.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.title, text: s.text })),
      }} />
      <article>
        <header className="nx-gridbg border-b-[1.5px] border-nx-ink pb-12 pt-[136px]">
          <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
            <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Help centre', href: '/help' }, { label: guide.title }]} />
            <div className="nx-rise flex flex-col gap-6 md:flex-row md:items-start">
              <span className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border-[1.5px] border-nx-ink shadow-[5px_5px_0_#0B1026]" style={{ background: tone.bg, color: tone.fg }}><Icon className="h-9 w-9" /></span>
              <div className="min-w-0 max-w-[860px]">
                <p className="nx-kicker">{guide.category}</p>
                <h1 className="mt-4 text-[clamp(36px,5.2vw,72px)] font-extrabold leading-[0.98]">{guide.title}</h1>
                <p className="mt-5 max-w-[680px] text-[18px] leading-[1.6] text-nx-ink/75">{guide.intro}</p>
                <p className="mt-5 flex flex-wrap gap-2 text-[13.5px] font-semibold">
                  <span className="nx-chip"><Clock className="h-3.5 w-3.5" />About {guide.minutes} minutes</span>
                  <span className="nx-chip">{guide.steps.length} steps</span>
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto mt-14 grid max-w-[1280px] gap-14 px-5 lg:grid-cols-[1.15fr_1fr] lg:px-10">
          <div className="min-w-0">
            <ol className="relative space-y-6">
              <span className="absolute bottom-6 left-[21px] top-6 w-[2px] bg-nx-ink/15" aria-hidden="true" />
              {guide.steps.map((s, i) => (
                <li key={s.title} className="relative flex gap-5">
                  <span className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-xl border-[1.5px] border-nx-ink bg-nx-blue font-head text-[18px] font-extrabold text-white shadow-[3px_3px_0_#0B1026]">{i + 1}</span>
                  <div className="nx-card min-w-0 flex-1 p-5 !shadow-[3px_3px_0_#0B1026]">
                    <h2 className="text-[22px] font-bold leading-tight">{s.title}</h2>
                    <p className="mt-2 text-[16.5px] leading-[1.65] text-nx-ink/75">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>

            {guide.tips && guide.tips.length > 0 && (
              <div className="mt-10 rounded-[18px] border-[1.5px] border-nx-ink bg-nx-gold-tint p-6 shadow-[5px_5px_0_#FFB81C]">
                <p className="flex items-center gap-2 font-head text-[18px] font-extrabold"><span className="grid h-8 w-8 place-items-center rounded-lg border-[1.5px] border-nx-ink bg-nx-gold"><Lightbulb className="h-4 w-4" /></span>Good to know</p>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-[16px] text-nx-ink/85">
                  {guide.tips.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            )}
            {feature && (
              <p className="mt-8 text-[15px] text-nx-ink/75">More about this feature: <Link href={`/features/${feature.slug}`} className="font-semibold text-nx-blue underline underline-offset-4">{feature.name}</Link></p>
            )}
          </div>
          {guide.shot && (
            <div className="min-w-0 lg:sticky lg:top-32 lg:self-start">
              <div className="relative">
                <div className="absolute -right-3 -top-3 hidden h-full w-full rounded-[18px] bg-nx-blue lg:block" aria-hidden="true" />
                <div className="relative"><Shot name={guide.shot} /></div>
              </div>
            </div>
          )}
        </div>
      </article>

      <Band tone="dark">
        <p className="nx-kicker">More guides</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {more.map((g) => (
            <Link key={g.slug} href={`/help/${g.slug}`} className="group rounded-[18px] border-[1.5px] border-white/80 p-6 shadow-[5px_5px_0_#FFB81C] transition-transform hover:-translate-y-1">
              <p className="flex items-start justify-between gap-3 font-head text-[22px] font-bold leading-tight">{g.title}<ArrowUpRight className="mt-1 h-5 w-5 shrink-0 text-nx-gold transition-transform group-hover:rotate-45" /></p>
              <p className="mt-2 text-[14.5px] text-white/75">{g.intro}</p>
            </Link>
          ))}
        </div>
      </Band>
      <ClosingCTA title="Try it on your own outlet." />
    </PageShell>
  );
}
