import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { POSTS } from '@/lib/marketing/posts';
import { PageShell, Breadcrumbs, SectionTitle, ClosingCTA } from '@/components/site/PageShell';
import { Eyebrow } from '@/components/site/Site';
import { Art } from '@/components/site/Art';
import { Shot } from '@/components/site/Shot';

export const metadata: Metadata = {
  title: 'Blog | Bill Nexa',
  description: 'Practical notes for restaurant and food business owners: billing, kitchens, stock and cash.',
  alternates: { canonical: '/blog' },
};

export default function BlogPage() {
  const [lead, ...rest] = POSTS;
  return (
    <PageShell>
      <section className="nx-gridbg relative border-b-[1.5px] border-nx-ink pb-14 pt-[136px]">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Blog' }]} />
          <div className="nx-rise">
            <Eyebrow>Blog</Eyebrow>
            <h1 className="mt-6 max-w-[1000px] text-[clamp(42px,6.4vw,92px)] font-extrabold leading-[0.95]">Notes for people who <span className="nx-mark">run</span> a food outlet.</h1>
            <p className="mt-6 max-w-[560px] text-[18px] leading-[1.6] text-nx-ink/75">Practical writing on billing, kitchens, stock and cash.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-[1280px] px-5 lg:px-10">
        {POSTS.length === 0 ? (
          <div className="nx-card max-w-[640px] p-10">
            <SectionTitle title="Our first articles are on the way." intro="Nothing is published yet. In the meantime, the FAQ and the how-it-works page answer most setup questions." />
            <div className="mt-8 flex flex-wrap gap-6 text-[15px]">
              <Link href="/faq" className="text-nx-blue underline underline-offset-4">Help and FAQ</Link>
              <Link href="/how-it-works" className="text-nx-blue underline underline-offset-4">How it works</Link>
            </div>
          </div>
        ) : (
          <>
            <Link href={`/blog/${lead.slug}`} className="nx-card nx-card-hover group grid overflow-hidden !rounded-[22px] lg:grid-cols-[1.2fr_1fr]">
              <div className="min-w-0 border-b-[1.5px] border-nx-ink bg-nx-blue-tint p-5 lg:border-b-0 lg:border-r-[1.5px]">
                {lead.shot ? <Shot name={lead.shot} sizes="(min-width: 1024px) 55vw, 100vw" /> : <Art slug="reports-and-exports" label={lead.title} photo={lead.photo} />}
              </div>
              <div className="flex flex-col justify-center p-7 lg:p-10">
                <p className="flex items-center gap-3 text-[13px] font-semibold text-nx-ink/70"><span className="rounded-md bg-nx-gold px-2 py-0.5 font-bold text-nx-ink">Latest</span>{lead.date}</p>
                <h2 className="mt-4 text-[clamp(26px,3vw,40px)] font-extrabold leading-[1.04] group-hover:text-nx-blue">{lead.title}</h2>
                <p className="mt-4 text-[16.5px] leading-relaxed text-nx-ink/75">{lead.summary}</p>
                <span className="mt-6 inline-flex h-10 w-10 items-center justify-center rounded-lg border-[1.5px] border-nx-ink bg-nx-gold transition-transform group-hover:rotate-45"><ArrowUpRight className="h-5 w-5" /></span>
              </div>
            </Link>
            {rest.length > 0 && (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((p) => (
                  <Link key={p.slug} href={`/blog/${p.slug}`} className="nx-card nx-card-hover group flex min-w-0 flex-col overflow-hidden !rounded-[18px] p-3">
                    <div className="overflow-hidden rounded-xl">
                      {p.shot ? <Shot name={p.shot} crop className="!shadow-none !border-0 !rounded-none" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" /> : <Art slug="reports-and-exports" label={p.title} photo={p.photo} className="!border-0 !rounded-xl" />}
                    </div>
                    <div className="px-2 pb-2 pt-4">
                      <p className="text-[13px] font-semibold text-nx-ink/70">{p.date}</p>
                      <h3 className="mt-1 text-[22px] font-bold leading-tight group-hover:text-nx-blue">{p.title}</h3>
                      <p className="mt-2 text-[14.5px] leading-snug text-nx-ink/70">{p.summary}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </section>
      <ClosingCTA title="Put it into practice. Start free." />
    </PageShell>
  );
}
